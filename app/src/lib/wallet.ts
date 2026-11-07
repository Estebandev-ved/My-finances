/**
 * Wallet de la persona. Dos cosas separadas:
 *
 * 1) La dirección PÚBLICA que quiere "mirar" (solo lectura). Se guarda en localStorage con la clave
 *    `myfinance:wallet`, NO en Dexie. Motivo: todo lo que está en Dexie viaja en la copia de seguridad
 *    en la nube (backup.ts / cloud.ts) y alimenta estadísticas del grupo. Una dirección pública enlaza una
 *    identidad con todo su historial en la cadena, así que se queda solo en este dispositivo, como el PIN o
 *    el consentimiento de hábitos.
 *
 * 2) La conexión para FIRMAR envíos, vía el proveedor inyectado (window.ethereum, EIP-1193). La app nunca
 *    ve ni guarda llaves privadas ni frases semilla: solo le pide a la wallet que firme y envíe. La cuenta
 *    conectada vive en memoria; no se guarda.
 */
import type { Address, Hash } from 'viem'
import { useSyncExternalStore } from 'react'
import { activeNet, assertAllowed, chainOf, erc20Abi, publicClient, readBalance, type Net } from './chain'

/* ───────────── Dirección guardada ───────────── */

const KEY = 'myfinance:wallet'

export interface SavedWallet {
  address: Address
  /** Cuenta 'crypto' de Myfinance con la que se compara el saldo (opcional; nunca se modifica sola) */
  accountId?: number
}

function read(): SavedWallet | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<SavedWallet>
    if (typeof p.address === 'string' && /^0x[0-9a-fA-F]{40}$/.test(p.address)) return { address: p.address as Address, accountId: typeof p.accountId === 'number' ? p.accountId : undefined }
  } catch {
    /* sin almacenamiento o dato dañado */
  }
  return null
}

let state = read()
const listeners = new Set<() => void>()

function write(next: SavedWallet | null) {
  state = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

export const saveWallet = (w: SavedWallet) => write(w)
export const clearWallet = () => write(null)
export const linkAccount = (accountId: number | undefined) => state && write({ ...state, accountId })

export function useSavedWallet(): SavedWallet | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => state,
  )
}

/* ───────────── Conexión para firmar ───────────── */

export interface Eip1193 {
  request(args: { method: string; params?: unknown[] | object }): Promise<unknown>
}

/** El proveedor inyectado por la extensión o la app wallet (MetaMask, Rabby, navegador de Trust/Coinbase Wallet…). */
export function injectedProvider(): Eip1193 | null {
  const w = window as unknown as { ethereum?: Eip1193 }
  return w.ethereum && typeof w.ethereum.request === 'function' ? w.ethereum : null
}

/** Pide a la wallet que comparta su dirección pública (la wallet abre su propio aviso). */
export async function connectInjected(): Promise<Address> {
  const p = injectedProvider()
  if (!p) throw new Error('NO_WALLET')
  const accounts = (await p.request({ method: 'eth_requestAccounts' })) as string[]
  if (!accounts?.[0]) throw new Error('Tu wallet no compartió ninguna cuenta.')
  return accounts[0] as Address
}

/** Pone la wallet en la red correcta; si no la tiene, le pide agregarla. */
export async function ensureChain(net: Net) {
  assertAllowed(net)
  const p = injectedProvider()
  if (!p) throw new Error('NO_WALLET')
  const hex = `0x${net.chainId.toString(16)}`
  try {
    await p.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: hex }] })
  } catch (e) {
    if ((e as { code?: number }).code !== 4902) throw e
    await p.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: hex,
          chainName: net.name,
          nativeCurrency: { name: net.nativeSymbol, symbol: net.nativeSymbol, decimals: 18 },
          rpcUrls: [net.rpcs[0].url],
          blockExplorerUrls: [net.explorer],
        },
      ],
    })
  }
}

/** Traduce los errores típicos de wallets y RPC a algo que se entienda. */
export function friendlyError(e: unknown): string {
  const err = e as { code?: number; name?: string; shortMessage?: string; message?: string }
  const msg = `${err?.shortMessage ?? ''} ${err?.message ?? ''}`
  if (err?.code === 4001 || err?.name === 'UserRejectedRequestError' || /user rejected|user denied/i.test(msg)) return 'Cancelaste en tu wallet. No se envió nada.'
  if (err?.code === -32002) return 'Tu wallet ya tiene una solicitud abierta. Ábrela y respóndela.'
  if (/insufficient funds|exceeds the balance|gas required exceeds/i.test(msg)) return 'No te alcanza para la comisión de red (gas). En testnet, pídele ETH de prueba al faucet.'
  if (/transfer amount exceeds balance|exceeds balance/i.test(msg)) return 'No tienes suficiente saldo de esa moneda.'
  if (err?.message === 'NO_WALLET') return 'No encontré una wallet en este navegador. Abre Myfinance desde el navegador de tu wallet o instala una extensión.'
  return (err?.shortMessage ?? err?.message ?? 'Algo falló.').slice(0, 180)
}

export interface SendResult {
  hash: Hash
  /** 'success' si la red lo confirmó; 'timeout' si no se alcanzó a confirmar a tiempo (no significa que falló) */
  status: 'success' | 'reverted' | 'timeout'
}

/**
 * Envía la stablecoin desde la wallet conectada. Pasos: red correcta → simulación (detecta fallos antes de firmar)
 * → la WALLET pide la firma → se espera la confirmación en la red. `amount` es texto decimal ("12.5").
 * La pantalla de confirmación (dirección completa, red, monto y aviso de irreversible) es responsabilidad de SendCrypto.tsx.
 */
export async function sendStable(args: { from: Address; to: Address; amount: string; net?: Net; onSigned?: (hash: Hash) => void }): Promise<SendResult> {
  const net = args.net ?? activeNet()
  assertAllowed(net)
  const provider = injectedProvider()
  if (!provider) throw new Error('NO_WALLET')
  if (!/^\d+(\.\d{1,6})?$/.test(args.amount)) throw new Error('Monto inválido: usa números con hasta 6 decimales.')
  if (args.to.toLowerCase() === net.token.address.toLowerCase()) throw new Error('Esa es la dirección del contrato de la moneda: enviar ahí la pierde para siempre.')

  const { createWalletClient, custom, parseUnits } = await import('viem')
  const value = parseUnits(args.amount, net.token.decimals)
  if (value <= 0n) throw new Error('El monto debe ser mayor que cero.')

  await ensureChain(net)
  const chain = await chainOf(net)
  const reader = await publicClient(net)
  const wallet = createWalletClient({ account: args.from, chain, transport: custom(provider) })

  // Mensaje claro antes de pedir firma (cada token revierte con un texto distinto)
  if ((await readBalance(args.from, net)).raw < value) throw new Error('No tienes suficiente saldo de esa moneda.')

  // Si la wallet cambió de red o de cuenta por su lado, no firmamos nada.
  const live = await wallet.getChainId()
  if (live !== net.chainId) throw new Error(`Tu wallet está en otra red (${live}). Cámbiala a ${net.name}.`)

  const { request } = await reader.simulateContract({ account: args.from, address: net.token.address, abi: erc20Abi, functionName: 'transfer', args: [args.to, value] })
  const hash = await wallet.writeContract(request)
  args.onSigned?.(hash)

  try {
    const receipt = await reader.waitForTransactionReceipt({ hash, timeout: 90_000 })
    return { hash, status: receipt.status === 'success' ? 'success' : 'reverted' }
  } catch {
    return { hash, status: 'timeout' }
  }
}
