/**
 * Cripto NO custodial: lectura de saldo y movimientos de stablecoin directo desde RPC públicos.
 *
 * - Sin backend y sin claves de API: solo RPC públicos (se pueden cambiar abajo).
 * - viem se carga con import() dinámico: no entra al bundle inicial de la PWA.
 * - Aquí NUNCA hay llaves privadas ni frases semilla. Firmar es cosa de la wallet de la persona (ver wallet.ts).
 *
 * Red por defecto: Base Sepolia (testnet). Razones: USDC de prueba oficial de Circle con faucet público
 * (faucet.circle.com), gas barato y estable, y Base es la red que más se parece a donde terminaría el
 * piloto en real (USDC nativo, comisiones de centavos). Polygon Amoy fue la alternativa, pero su faucet
 * de POL y de USDC es más inestable.
 */
import type { Address, Chain, Hash, PublicClient } from 'viem'

/**
 * Interruptor de seguridad. Mientras sea false, NINGUNA función de este módulo ni de wallet.ts toca mainnet.
 * No hay forma de activarlo desde la interfaz: hay que cambiar esta línea en el código y publicar de nuevo.
 */
export const MAINNET_ENABLED = false

export type NetId = 'base-sepolia' | 'base'

export interface RpcEndpoint {
  url: string
  /** Máximo de bloques que acepta este RPC en eth_getLogs */
  maxLogRange: number
}

export interface Net {
  id: NetId
  name: string
  chainId: number
  testnet: boolean
  nativeSymbol: string
  rpcs: RpcEndpoint[]
  explorer: string
  /** Segundos aproximados entre bloques (para estimar cuánto historial cubre una búsqueda) */
  blockTime: number
  token: { symbol: 'USDC'; address: Address; decimals: number }
  /** Dónde conseguir plata de prueba (solo testnet) */
  faucet?: string
}

export const NETWORKS: Record<NetId, Net> = {
  'base-sepolia': {
    id: 'base-sepolia',
    name: 'Base Sepolia (de prueba)',
    chainId: 84532,
    testnet: true,
    nativeSymbol: 'ETH',
    rpcs: [
      { url: 'https://base-sepolia-rpc.publicnode.com', maxLogRange: 40_000 },
      { url: 'https://sepolia.base.org', maxLogRange: 200 },
    ],
    explorer: 'https://sepolia.basescan.org',
    blockTime: 2,
    token: { symbol: 'USDC', address: '0x036CbD53842c5426634e7929541eC2318f3dCF7e', decimals: 6 },
    faucet: 'https://faucet.circle.com',
  },
  base: {
    id: 'base',
    name: 'Base (red real)',
    chainId: 8453,
    testnet: false,
    nativeSymbol: 'ETH',
    rpcs: [
      { url: 'https://base-rpc.publicnode.com', maxLogRange: 40_000 },
      { url: 'https://mainnet.base.org', maxLogRange: 10_000 },
    ],
    explorer: 'https://basescan.org',
    blockTime: 2,
    token: { symbol: 'USDC', address: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', decimals: 6 },
  },
}

/** La red con la que trabaja la app: testnet salvo que MAINNET_ENABLED se cambie en el código. */
export const activeNet = (): Net => (MAINNET_ENABLED ? NETWORKS.base : NETWORKS['base-sepolia'])

/** Corta si alguien intenta usar una red no habilitada. Todas las funciones que firman o leen la pasan. */
export function assertAllowed(net: Net) {
  if (!net.testnet && !MAINNET_ENABLED) throw new Error('La red real está desactivada en esta versión.')
}

const loadViem = () => import('viem')

const ERC20 = [
  { type: 'function', name: 'balanceOf', stateMutability: 'view', inputs: [{ name: 'a', type: 'address' }], outputs: [{ type: 'uint256' }] },
  { type: 'function', name: 'transfer', stateMutability: 'nonpayable', inputs: [{ name: 'to', type: 'address' }, { name: 'value', type: 'uint256' }], outputs: [{ type: 'bool' }] },
  { type: 'event', name: 'Transfer', inputs: [{ name: 'from', type: 'address', indexed: true }, { name: 'to', type: 'address', indexed: true }, { name: 'value', type: 'uint256' }] },
] as const

export const erc20Abi = ERC20

/** Definición mínima de la cadena (evita importar 'viem/chains', que trae cientos de redes). */
export async function chainOf(net: Net): Promise<Chain> {
  const { defineChain } = await loadViem()
  return defineChain({
    id: net.chainId,
    name: net.name,
    nativeCurrency: { name: net.nativeSymbol, symbol: net.nativeSymbol, decimals: 18 },
    rpcUrls: { default: { http: net.rpcs.map((r) => r.url) } },
    blockExplorers: { default: { name: 'Explorer', url: net.explorer } },
    testnet: net.testnet,
  })
}

const clients = new Map<string, PublicClient>()

/** Cliente de lectura contra un RPC concreto (o todos con respaldo, si no se pide uno). */
export async function publicClient(net: Net, rpcIndex?: number): Promise<PublicClient> {
  assertAllowed(net)
  const key = `${net.id}:${rpcIndex ?? 'all'}`
  const hit = clients.get(key)
  if (hit) return hit
  const { createPublicClient, http, fallback } = await loadViem()
  const chain = await chainOf(net)
  const transport = rpcIndex === undefined ? fallback(net.rpcs.map((r) => http(r.url, { timeout: 12_000, retryCount: 1 }))) : http(net.rpcs[rpcIndex].url, { timeout: 12_000, retryCount: 1 })
  const c = createPublicClient({ chain, transport }) as PublicClient
  clients.set(key, c)
  return c
}

export type AddressCheck = { ok: true; address: Address; checksummed: boolean } | { ok: false; reason: string }

/**
 * Valida una dirección pública EVM: formato 0x + 40 hex y, si trae mayúsculas y minúsculas,
 * que el checksum (EIP-55) coincida. Una dirección toda en minúscula no trae checksum que revisar: se acepta,
 * pero se avisa con checksummed=false.
 */
export async function checkAddress(raw: string): Promise<AddressCheck> {
  const text = raw.trim()
  if (!text) return { ok: false, reason: 'Pega tu dirección pública.' }
  // Protección: si pegaron una llave privada o una frase semilla, no se sigue ni se guarda nada.
  if (/^(0x)?[0-9a-fA-F]{64}$/.test(text) || text.split(/\s+/).length >= 12) return { ok: false, reason: 'Eso parece una llave privada o una frase semilla. NUNCA la pegues aquí ni en ningún sitio: aquí solo va la dirección pública (0x…, 42 caracteres).' }
  if (/^[a-z0-9]{1,}\.eth$/i.test(text)) return { ok: false, reason: 'Los nombres .eth no se aceptan: pega la dirección que empieza por 0x.' }
  if (!/^0x[0-9a-fA-F]{40}$/.test(text)) return { ok: false, reason: 'Una dirección válida empieza por 0x y tiene 42 caracteres. Revisa que no falte nada.' }
  const { isAddress, getAddress } = await loadViem()
  const mixed = /[a-f]/.test(text.slice(2)) && /[A-F]/.test(text.slice(2))
  if (mixed && !isAddress(text, { strict: true })) return { ok: false, reason: 'El checksum no coincide: alguna letra está mal copiada. No uses esta dirección.' }
  if (/^0x0{40}$/.test(text)) return { ok: false, reason: 'Esa es la dirección cero, donde la plata se pierde para siempre.' }
  return { ok: true, address: getAddress(text), checksummed: mixed }
}

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`
export const explorerAddress = (net: Net, a: string) => `${net.explorer}/address/${a}`
export const explorerTx = (net: Net, h: string) => `${net.explorer}/tx/${h}`

export interface Balance {
  raw: bigint
  /** En unidades de la stablecoin (1 = 1 USDC) */
  units: number
  text: string
}

export async function readBalance(address: Address, net: Net = activeNet()): Promise<Balance> {
  const [client, { formatUnits }] = await Promise.all([publicClient(net), loadViem()])
  const raw = (await client.readContract({ address: net.token.address, abi: ERC20, functionName: 'balanceOf', args: [address] })) as bigint
  const text = formatUnits(raw, net.token.decimals)
  return { raw, units: Number(text), text }
}

export interface Movement {
  hash: Hash
  dir: 'in' | 'out'
  /** La otra punta del movimiento */
  other: Address
  units: number
  block: bigint
  /** ms desde epoch, si se pudo leer el bloque */
  time?: number
}

/**
 * Últimos movimientos de la stablecoin, leyendo los eventos Transfer del contrato (RPC público, sin indexador).
 * Busca hacia atrás por tramos hasta juntar `want` movimientos o gastar `maxChunks` tramos.
 * Los RPC gratuitos limitan el rango de eth_getLogs, por eso es por tramos; un historial muy viejo puede no aparecer.
 */
export async function readMovements(address: Address, net: Net = activeNet(), want = 8, maxChunks = 8): Promise<{ items: Movement[]; scannedDays: number }> {
  assertAllowed(net)
  const { parseAbiItem, formatUnits } = await loadViem()
  const event = parseAbiItem('event Transfer(address indexed from, address indexed to, uint256 value)')

  // Se prueba cada RPC en orden: el primero que responda todos sus tramos gana.
  let lastError: unknown
  for (let i = 0; i < net.rpcs.length; i++) {
    const range = net.rpcs[i].maxLogRange
    // Un RPC de rango diminuto (200 bloques) no sirve para historial: se salta si hay otro.
    if (range < 1000 && i < net.rpcs.length - 1) continue
    try {
      const client = await publicClient(net, i)
      const head = await client.getBlockNumber()
      const found: Movement[] = []
      let scanned = 0n
      for (let c = 0; c < maxChunks && found.length < want; c++) {
        const toBlock = head - BigInt(c * range)
        if (toBlock < 0n) break
        const fromBlock = toBlock - BigInt(range) + 1n > 0n ? toBlock - BigInt(range) + 1n : 0n
        const [out, inn] = await Promise.all([
          client.getLogs({ address: net.token.address, event, args: { from: address }, fromBlock, toBlock }),
          client.getLogs({ address: net.token.address, event, args: { to: address }, fromBlock, toBlock }),
        ])
        scanned += toBlock - fromBlock + 1n
        const seen = new Set<string>()
        for (const l of [...out, ...inn]) {
          const key = `${l.transactionHash}:${l.logIndex}`
          if (seen.has(key) || !l.args.from || !l.args.to || l.args.value === undefined) continue
          seen.add(key)
          const mine = l.args.from.toLowerCase() === address.toLowerCase()
          found.push({
            hash: l.transactionHash as Hash,
            dir: mine ? 'out' : 'in',
            other: mine ? l.args.to : l.args.from,
            units: Number(formatUnits(l.args.value, net.token.decimals)),
            block: l.blockNumber as bigint,
          })
        }
        if (fromBlock === 0n) break
      }
      found.sort((a, z) => (z.block > a.block ? 1 : z.block < a.block ? -1 : 0))
      const items = found.slice(0, want)
      // Fecha de cada bloque (máx. 10 consultas, en paralelo)
      const blocks = [...new Set(items.map((m) => m.block))]
      const stamps = new Map<bigint, number>()
      await Promise.all(
        blocks.map(async (b) => {
          try {
            const blk = await client.getBlock({ blockNumber: b })
            stamps.set(b, Number(blk.timestamp) * 1000)
          } catch {
            /* sin fecha */
          }
        }),
      )
      for (const m of items) m.time = stamps.get(m.block)
      return { items, scannedDays: Math.round((Number(scanned) * net.blockTime) / 86_400) }
    } catch (e) {
      lastError = e
    }
  }
  throw lastError ?? new Error('Ningún RPC respondió.')
}
