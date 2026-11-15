import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDownLeft, ArrowUpRight, ExternalLink, RefreshCw, Send, ShieldCheck, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { CoinPreorderCard } from '../components/CoinPreorderCard'
import { SendCrypto } from '../components/SendCrypto'
import { SubPage } from '../components/SubPage'
import { isCrypto } from '../lib/accounts'
import { activeNet, checkAddress, explorerAddress, explorerTx, readBalance, readMovements, shortAddress, type Balance, type Movement } from '../lib/chain'
import { db } from '../lib/db'
import { clearWallet, linkAccount, saveWallet, useSavedWallet } from '../lib/wallet'

const net = activeNet()
const fmt = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const when = (t?: number) => (t ? new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(t) : '')

/** Mi cripto: mira el saldo y los movimientos de tu wallet (solo lectura) y, si quieres, envía firmando con tu propia wallet. */
export function CryptoPage() {
  const saved = useSavedWallet()
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const [balance, setBalance] = useState<Balance | null>(null)
  const [moves, setMoves] = useState<{ items: Movement[]; scannedDays: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const [readError, setReadError] = useState('')
  const [sending, setSending] = useState(false)

  const address = saved?.address
  const cryptoAccounts = (accounts ?? []).filter(isCrypto)
  const linked = cryptoAccounts.find((a) => a.id === saved?.accountId)

  const load = useCallback(async () => {
    if (!address) return
    setLoading(true)
    setReadError('')
    try {
      const [b, m] = await Promise.all([readBalance(address, net), readMovements(address, net)])
      setBalance(b)
      setMoves(m)
    } catch {
      setReadError('No pude leer la red ahora mismo. Los servidores públicos a veces se llenan: intenta de nuevo en un momento.')
    } finally {
      setLoading(false)
    }
  }, [address])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- cargar los datos de la red al abrir la pantalla
    void load()
  }, [load])

  const save = async () => {
    setError('')
    const c = await checkAddress(input)
    if (!c.ok) return setError(c.reason)
    saveWallet({ address: c.address })
    setInput('')
  }

  const diff = balance && linked ? balance.units - linked.balance : 0

  return (
    <SubPage
      title="Mi cripto"
      right={
        address && (
          <button onClick={load} disabled={loading} aria-label="Actualizar" className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-muted">
            <RefreshCw size={17} className={loading ? 'motion-safe:animate-spin' : ''} />
          </button>
        )
      }
    >
      {net.testnet && (
        <p className="rise t-bar t-bar-warn p-3 text-sm leading-snug">
          <b>Modo de prueba · {net.name}.</b> Aquí la plata es de mentiras: sirve para aprender y practicar sin arriesgar nada.
          {net.faucet && (
            <>
              {' '}
              <a href={net.faucet} target="_blank" rel="noopener noreferrer" className="underline">
                Conseguir USDC de prueba
              </a>
              .
            </>
          )}
        </p>
      )}

      <CoinPreorderCard />

      {!address ? (
        <section className="rise t-ink space-y-3 p-4">
          <h2 className="font-display text-lg font-bold">Mira tu wallet, sin riesgo</h2>
          <p className="text-sm text-ink/85">Pega tu dirección <b>pública</b> (empieza por 0x) y te muestro tu saldo de {net.token.symbol} y tus últimos movimientos. Solo leo lo que ya es público en la red.</p>
          <p className="flex gap-2 text-xs text-muted">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-income" />
            Myfinance nunca te pide ni guarda tu frase semilla ni tus llaves privadas. Si alguien te las pide, es una estafa.
          </p>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="0x…" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Dirección pública" className="w-full rounded-md border border-line bg-elevated px-3 py-3 font-mono text-sm outline-none focus:border-brand" />
          {error && <p className="t-bar t-bar-expense p-3 text-sm">{error}</p>}
          <button onClick={save} disabled={!input.trim()} className="t-ink w-full py-3 font-display font-bold disabled:opacity-40">
            Ver mi saldo
          </button>
        </section>
      ) : (
        <>
          <section className="rise t-big p-4">
            <p className="text-[11px] font-semibold tracking-wider text-muted">SALDO EN LA WALLET · {net.token.symbol}</p>
            <p className="tabular mt-1 font-display text-4xl font-bold leading-none">{balance ? fmt.format(balance.units) : '…'}</p>
            <p className="mt-2 flex items-center gap-2 text-xs text-muted">
              <span className="font-mono">{shortAddress(address)}</span>
              <a href={explorerAddress(net, address)} target="_blank" rel="noopener noreferrer" aria-label="Ver en el explorador" className="inline-flex items-center gap-0.5 underline">
                explorador <ExternalLink size={11} />
              </a>
            </p>
            {readError && <p className="t-bar t-bar-expense mt-3 p-3 text-sm">{readError}</p>}
          </section>

          <section className="rise t-bar t-bar-tip space-y-2 p-4" style={{ animationDelay: '60ms' }}>
            <h2 className="h-mark font-display text-base font-bold">Comparar con mi cuenta</h2>
            {cryptoAccounts.length === 0 ? (
              <p className="text-sm text-muted">Cuando tengas una cuenta de cripto en Myfinance, puedes vincularla para comparar. Nosotros nunca cambiamos su saldo por nuestra cuenta.</p>
            ) : (
              <>
                <select
                  value={saved?.accountId ?? ''}
                  onChange={(e) => linkAccount(e.target.value ? Number(e.target.value) : undefined)}
                  aria-label="Cuenta de Myfinance a comparar"
                  className="w-full rounded-md border border-line bg-elevated px-3 py-2 text-sm"
                >
                  <option value="">Sin vincular</option>
                  {cryptoAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                {linked && balance && (
                  <p className="text-sm leading-snug">
                    Tu wallet dice <b className="tabular">{fmt.format(balance.units)}</b>, tu cuenta dice <b className="tabular">{fmt.format(linked.balance)}</b>.{' '}
                    {Math.abs(diff) < 0.01 ? (
                      <span className="text-income">Coinciden.</span>
                    ) : (
                      <span className="text-warn">
                        Hay {fmt.format(Math.abs(diff))} de diferencia. Si es real, anótalo tú como ingreso o gasto: aquí no cambio nada solo.
                      </span>
                    )}
                  </p>
                )}
              </>
            )}
          </section>

          <button onClick={() => setSending(true)} className="rise t-ink flex w-full items-center justify-center gap-2 py-3 font-display font-bold" style={{ animationDelay: '100ms' }}>
            <Send size={17} /> Enviar {net.token.symbol}
          </button>

          <section className="rise space-y-2.5" style={{ animationDelay: '140ms' }}>
            <h2 className="h-mark font-display text-base font-bold">Últimos movimientos</h2>
            {!moves ? (
              <p className="text-sm text-muted">{loading ? 'Leyendo la red…' : 'Sin datos todavía.'}</p>
            ) : moves.items.length === 0 ? (
              <p className="text-sm text-muted">No vi movimientos de {net.token.symbol} en los últimos {Math.max(1, moves.scannedDays)} días. Si tu wallet es más vieja, míralo en el explorador.</p>
            ) : (
              <>
                <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
                  {moves.items.map((m, i) => (
                    <li key={`${m.hash}-${i}`} className="flex items-center gap-3 px-3.5 py-3">
                      <span className={`flex size-9 shrink-0 items-center justify-center rounded-md ${m.dir === 'in' ? 'bg-income/15 text-income' : 'bg-expense/15 text-expense'}`}>{m.dir === 'in' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{m.dir === 'in' ? 'Recibiste de' : 'Enviaste a'} <span className="font-mono">{shortAddress(m.other)}</span></span>
                        <span className="block text-xs text-muted">{when(m.time)}</span>
                      </span>
                      <span className="text-right">
                        <span className={`tabular block text-sm font-bold ${m.dir === 'in' ? 'text-income' : 'text-expense'}`}>
                          {m.dir === 'in' ? '+' : '−'}
                          {fmt.format(m.units)}
                        </span>
                        <a href={explorerTx(net, m.hash)} target="_blank" rel="noopener noreferrer" className="text-[11px] text-muted underline">
                          ver
                        </a>
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-muted">Busqué en los últimos ~{Math.max(1, moves.scannedDays)} días. Para más historia, usa el explorador.</p>
              </>
            )}
          </section>

          <button
            onClick={() => {
              if (confirm('¿Quitar esta dirección de Myfinance? No pasa nada con tu wallet ni con tu plata.')) {
                setBalance(null)
                setMoves(null)
                clearWallet()
              }
            }}
            className="rise flex w-full items-center justify-center gap-2 py-2 text-sm text-muted"
          >
            <Trash2 size={15} /> Quitar esta dirección
          </button>
        </>
      )}

      {sending && <SendCrypto net={net} accounts={accounts ?? []} defaultAccountId={saved?.accountId} onClose={() => { setSending(false); void load() }} />}
    </SubPage>
  )
}
