import { AlertTriangle, ExternalLink, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { isCrypto } from '../lib/accounts'
import { checkAddress, explorerTx, type Net } from '../lib/chain'
import type { Account } from '../lib/db'
import { addTx } from '../lib/transactions'
import { connectInjected, friendlyError, injectedProvider, sendStable, type SendResult } from '../lib/wallet'
import { Sheet } from './Sheet'
import { nowMs } from '../lib/clock'

type Step = 'form' | 'confirm' | 'sending' | 'done'

/**
 * Envío de stablecoin firmado por la wallet de la persona. Myfinance nunca ve llaves ni frases semilla:
 * solo le pide a la wallet (window.ethereum) que firme. Flujo: datos → confirmación → firma en la wallet → registro del gasto.
 */
export function SendCrypto({ net, accounts, defaultAccountId, onClose }: { net: Net; accounts: Account[]; defaultAccountId?: number; onClose: () => void }) {
  const cryptoAccounts = accounts.filter(isCrypto)
  const [step, setStep] = useState<Step>('form')
  const [from, setFrom] = useState<`0x${string}` | null>(null)
  const [to, setTo] = useState('')
  const [amount, setAmount] = useState('')
  const [toOk, setToOk] = useState<`0x${string}` | null>(null)
  const [record, setRecord] = useState(!net.testnet && cryptoAccounts.length > 0)
  const [accountId, setAccountId] = useState<number | undefined>(defaultAccountId ?? cryptoAccounts[0]?.id)
  const [ack, setAck] = useState(false)
  const [error, setError] = useState('')
  const [hash, setHash] = useState<string>('')
  const [result, setResult] = useState<SendResult | null>(null)
  const [recorded, setRecorded] = useState(false)
  const hasWallet = !!injectedProvider()

  const connect = async () => {
    setError('')
    try {
      setFrom(await connectInjected())
    } catch (e) {
      setError(friendlyError(e))
    }
  }

  const amountValid = /^\d+([.,]\d{1,6})?$/.test(amount.trim()) && Number(amount.replace(',', '.')) > 0
  const cleanAmount = amount.trim().replace(',', '.')

  const review = async () => {
    setError('')
    const c = await checkAddress(to)
    if (!c.ok) return setError(c.reason)
    if (from && c.address.toLowerCase() === from.toLowerCase()) return setError('Esa es tu misma wallet. Pega la dirección de a quién le vas a enviar.')
    if (c.address.toLowerCase() === net.token.address.toLowerCase()) return setError('Esa es la dirección del contrato de la moneda, no de una persona.')
    setToOk(c.address)
    setAck(false)
    setStep('confirm')
  }

  const recordExpense = async (r: SendResult) => {
    const acc = record ? cryptoAccounts.find((a) => a.id === accountId) : undefined
    if (!acc || !toOk || recorded) return
    const cop = Math.round(Number(cleanAmount) * acc.rateToCop)
    await addTx({
      type: 'expense',
      amount: cop,
      category: 'Otro',
      accountId: acc.id,
      date: nowMs(),
      note: `Envío ${cleanAmount} ${net.token.symbol} a ${toOk.slice(0, 6)}…${toOk.slice(-4)}${net.testnet ? ' (red de prueba)' : ''} · tx ${r.hash.slice(0, 10)}…`,
    })
    setRecorded(true)
  }

  const send = async () => {
    if (!from || !toOk) return
    setError('')
    setStep('sending')
    try {
      const r = await sendStable({ from, to: toOk, amount: cleanAmount, net, onSigned: (h) => setHash(h) })
      setResult(r)
      setHash(r.hash)
      // Solo se anota el gasto cuando la red confirmó el envío.
      if (r.status === 'success') await recordExpense(r)
      setStep('done')
    } catch (e) {
      setError(friendlyError(e))
      setStep('form')
    }
  }

  return (
    <Sheet title={step === 'confirm' ? 'Confirma el envío' : 'Enviar ' + net.token.symbol} onClose={step === 'sending' ? () => undefined : onClose}>
      {net.testnet && (
        <p className="t-bar t-bar-warn mb-3 p-3 text-xs leading-snug">
          <b>Red de prueba.</b> Esta plata no vale nada. Es para practicar sin riesgo.
        </p>
      )}

      {step === 'form' && (
        <div className="space-y-4">
          {!hasWallet ? (
            <p className="t-bar t-bar-expense p-3 text-sm leading-snug">No encontré una wallet en este navegador. Abre Myfinance desde el navegador de tu wallet (MetaMask, Trust, Coinbase Wallet…) o instala una extensión como MetaMask o Rabby.</p>
          ) : !from ? (
            <div>
              <p className="text-sm text-ink/85">Conecta tu wallet. Tu wallet te pedirá permiso y después te pedirá firmar cada envío. Myfinance nunca ve tus llaves ni tu frase semilla.</p>
              <button onClick={connect} className="t-ink mt-3 w-full py-3 font-display font-bold">
                Conectar mi wallet
              </button>
            </div>
          ) : (
            <p className="rounded-md bg-elevated p-3 text-xs">
              Conectada: <span className="break-all font-mono">{from}</span>
            </p>
          )}

          <label className="block">
            <span className="text-xs font-semibold tracking-wider text-muted">DIRECCIÓN DE DESTINO</span>
            <input aria-label="Dirección de destino" value={to} onChange={(e) => setTo(e.target.value)} placeholder="0x…" autoCapitalize="off" autoCorrect="off" spellCheck={false} className="mt-1 w-full rounded-md border border-line bg-elevated px-3 py-3 font-mono text-sm outline-none focus:border-brand" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold tracking-wider text-muted">MONTO EN {net.token.symbol}</span>
            <input aria-label="Monto" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0.00" className="tabular mt-1 w-full rounded-md border border-line bg-elevated px-3 py-3 text-lg outline-none focus:border-brand" />
          </label>

          {cryptoAccounts.length > 0 ? (
            <div className="rounded-md border border-line p-3">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={record} onChange={(e) => setRecord(e.target.checked)} className="size-4 accent-[var(--color-brand)]" />
                Anotarlo como gasto en mi cuenta
              </label>
              {record && (
                <select aria-label="Cuenta donde anotarlo" value={accountId} onChange={(e) => setAccountId(Number(e.target.value))} className="mt-2 w-full rounded-md border border-line bg-elevated px-3 py-2 text-sm">
                  {cryptoAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              )}
              {net.testnet && record && <p className="mt-2 text-xs text-warn">Ojo: es plata de prueba. Si lo anotas, tu cuenta real va a bajar de saldo. Déjalo apagado si solo estás probando.</p>}
              <p className="mt-2 text-xs text-muted">Se anota solo cuando la red confirme el envío.</p>
            </div>
          ) : (
            <p className="text-xs text-muted">No tienes una cuenta de cripto en Myfinance, así que el envío no se anotará como gasto.</p>
          )}

          {error && <p className="t-bar t-bar-expense p-3 text-sm">{error}</p>}
          <button onClick={review} disabled={!from || !to.trim() || !amountValid} className="t-ink w-full py-3 font-display font-bold disabled:opacity-40">
            Revisar envío
          </button>
        </div>
      )}

      {step === 'confirm' && toOk && from && (
        <div className="space-y-4">
          <dl className="t-ticket divide-y divide-line text-sm">
            <Row label="Vas a enviar" value={<b className="tabular font-display text-xl">{cleanAmount} {net.token.symbol}</b>} />
            <Row label="Red" value={net.name} />
            <Row label="Desde" value={<span className="break-all font-mono text-xs">{from}</span>} />
            <Row label="Para (dirección completa)" value={<span className="break-all font-mono text-xs">{toOk}</span>} />
            <Row label="Comisión de red" value={`La paga tu wallet en ${net.nativeSymbol}`} />
          </dl>
          <p className="t-bar t-bar-expense flex gap-2 p-3 text-sm leading-snug">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-expense" />
            <span>
              <b>Las transacciones cripto no se pueden reversar.</b> Si la dirección está mal o es de otra persona, la plata no se recupera. Compara la dirección completa, no solo el inicio y el final.
            </span>
          </p>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 size-4 accent-[var(--color-brand)]" />
            Revisé la dirección y entiendo que no se puede reversar.
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setStep('form')} className="rounded-md border border-line bg-elevated py-3 font-semibold">
              Volver
            </button>
            <button onClick={send} disabled={!ack} className="t-ink py-3 font-display font-bold disabled:opacity-40">
              Firmar en mi wallet
            </button>
          </div>
        </div>
      )}

      {step === 'sending' && (
        <div className="space-y-3 py-6 text-center" role="status" aria-live="polite">
          <Loader2 size={32} className="mx-auto text-brand-soft motion-safe:animate-spin" />
          <p className="font-display font-bold">{hash ? 'Esperando que la red lo confirme…' : 'Mira tu wallet y firma el envío'}</p>
          <p className="text-xs text-muted">No cierres esta ventana. Puede tardar unos segundos.</p>
          {hash && (
            <a href={explorerTx(net, hash)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-brand-soft underline">
              Ver en el explorador <ExternalLink size={12} />
            </a>
          )}
        </div>
      )}

      {step === 'done' && result && (
        <div className="space-y-3">
          {result.status === 'success' && (
            <p className="t-bar t-bar-income flex gap-2 p-3 text-sm">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-income" />
              <span>
                <b>Enviado y confirmado en la red.</b> {recorded ? 'Ya lo anoté como gasto.' : 'No lo anoté como gasto (así lo dejaste).'}
              </span>
            </p>
          )}
          {result.status === 'reverted' && <p className="t-bar t-bar-expense p-3 text-sm"><b>La red rechazó el envío.</b> No se movió plata. No lo anoté como gasto.</p>}
          {result.status === 'timeout' && (
            <div className="t-bar t-bar-warn p-3 text-sm">
              <p>
                <b>Aún no veo la confirmación.</b> Puede que siga en camino. Revísalo en el explorador antes de volver a enviar, para no duplicarlo.
              </p>
              {record && !recorded && cryptoAccounts.length > 0 && (
                <button onClick={() => recordExpense(result)} className="mt-2 rounded-md border border-line bg-elevated px-3 py-2 text-xs font-semibold">
                  Ya se confirmó: anotarlo como gasto
                </button>
              )}
            </div>
          )}
          <a href={explorerTx(net, result.hash)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-brand-soft underline">
            Ver la transacción <ExternalLink size={13} />
          </a>
          <button onClick={onClose} className="t-ink w-full py-3 font-display font-bold">
            Listo
          </button>
        </div>
      )}
    </Sheet>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="px-3.5 py-2.5">
      <dt className="text-xs font-semibold tracking-wider text-muted">{label.toUpperCase()}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  )
}
