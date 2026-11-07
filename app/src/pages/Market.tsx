import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, Info, PiggyBank, Plus, RefreshCw, Rocket, Sprout, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Sheet } from '../components/Sheet'
import { SubPage } from '../components/SubPage'
import { TradingViewWidget } from '../components/TradingViewWidget'
import { nowMs } from '../lib/clock'
import { db } from '../lib/db'
import { formatCop } from '../lib/format'
import { isFlexible, useIncome } from '../lib/income'
import { addWatch, ASSET_TIPS, assetKind, BROKERS, brokersFor, CHART_PICKS, cleanChartSymbol, emergencySaved, marketStage, monthlyAverages, priceAgeDays, quoteUrl, removeWatch, reviewPurchase, updateWatchPrice, useWatchlist, VERDICT_TEXT, type WatchItem } from '../lib/market'
import { summarizeMoney } from '../lib/money'

const usd = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const price = (w: Pick<WatchItem, 'price' | 'currency'>) => (w.currency === 'USD' ? usd.format(w.price) : formatCop(w.price))
const LEVEL_STYLE = { ok: 't-bar-tip', warn: 't-bar-warn', stop: 't-bar-expense' } as const
const TAPE = [
  { proName: 'BINANCE:BTCUSDT', title: 'Bitcoin' },
  { proName: 'BINANCE:ETHUSDT', title: 'Ethereum' },
  { proName: 'BINANCE:SOLUSDT', title: 'Solana' },
  { proName: 'FX_IDC:USDCOP', title: 'USD/COP' },
  { proName: 'NASDAQ:AAPL', title: 'Apple' },
  { proName: 'NASDAQ:NVDA', title: 'Nvidia' },
]
const field = 'w-full rounded-md border border-line bg-elevated px-3 py-3 text-sm outline-none focus:border-brand'

/** Tu punto de partida: qué te conviene hacer antes de explorar, según tu colchón y lo que tienes libre. */
function StartCard({ info }: { info: ReturnType<typeof marketStage> }) {
  const pct = Math.min(100, Math.round((info.months / info.target) * 100))
  const copy = {
    cushion: { Icon: PiggyBank, title: 'Primero, tu colchón', body: 'Antes de mirar inversiones, lo más sólido es tener un fondo para imprevistos. Mientras lo armas, mira el dólar: es lo que más te toca en el día a día.', to: '/mas/metas', cta: 'Crear mi fondo de imprevistos' },
    building: { Icon: Sprout, title: 'Vas bien encaminado', body: `Tu colchón cubre ${info.months.toFixed(1)} de ${info.target} meses. Puedes aprender mirando, sin poner plata, mientras lo terminas${info.missing > 0 ? ` (te faltan ${formatCop(info.missing)})` : ''}.`, to: '/mas/metas', cta: 'Ver mis metas' },
    ready: { Icon: Rocket, title: 'Ya puedes explorar con calma', body: `Tu colchón está al día. Si algún día decides invertir, una referencia sana para ti sería no pasar de unos ${formatCop(info.canExplore)} (el 10 % de lo que tienes libre). No es una recomendación.`, to: '', cta: '' },
  }[info.stage]
  return (
    <section className="rise t-ink space-y-3 p-4" aria-label="Tu punto de partida">
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand-soft">
          <copy.Icon size={22} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wider text-muted">TU PUNTO DE PARTIDA</p>
          <p className="font-display text-lg font-bold leading-tight">{copy.title}</p>
        </div>
      </div>
      <p className="text-sm text-muted">{copy.body}</p>
      <div>
        <div className="flex justify-between text-[11px] text-muted">
          <span>Colchón de imprevistos</span>
          <span className="tabular">{info.months.toFixed(1)} de {info.target} meses</span>
        </div>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Avance de tu colchón">
          <div className={`h-full rounded-full transition-all duration-700 ${info.stage === 'ready' ? 'bg-income' : 'bg-brand'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>
      {copy.to && (
        <a href={copy.to} className="inline-flex min-h-11 items-center text-sm font-bold text-brand-soft">
          {copy.cta} →
        </a>
      )}
    </section>
  )
}

/** Mercado (fase 1, educativo): sigue acciones, revisa tu compra con tus números y ve a tu comisionista. La app no opera. */
export function MarketPage() {
  const list = useWatchlist()
  const income = useIncome()
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const pockets = useLiveQuery(() => db.pockets.toArray())
  const loans = useLiveQuery(() => db.loans.toArray())
  const goals = useLiveQuery(() => db.goals.toArray())
  const txs = useLiveQuery(() => db.transactions.toArray())

  const [symbol, setSymbol] = useState('')
  const [name, setName] = useState('')
  const [currency, setCurrency] = useState<'COP' | 'USD'>('USD')
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const [amount, setAmount] = useState('')
  const [reviewed, setReviewed] = useState(false)

  const [chart, setChart] = useState<string | null>(null)
  const [custom, setCustom] = useState('')
  const [buying, setBuying] = useState(false)
  const goChart = (raw: string) => {
    const s = cleanChartSymbol(raw)
    if (!s) return setError('Ese símbolo no es válido. Usa el formato BOLSA:SÍMBOLO, por ejemplo NASDAQ:MSFT.')
    setError('')
    setChart(s)
    setCustom('')
  }

  const ready = accounts && pockets && loans && goals && txs
  // Tu punto de partida: depende de tu colchón, lo que gastas y lo que tienes libre
  const start = useMemo(() => {
    if (!ready) return null
    const avg = monthlyAverages(txs, nowMs())
    return marketStage({ free: summarizeMoney(accounts, pockets, loans).free, emergency: emergencySaved(goals, pockets), monthlyExpense: avg.expense, flexible: isFlexible(income) })
  }, [ready, accounts, pockets, loans, goals, txs, income])
  // La gráfica arranca según tu punto de partida; luego eliges tú
  const current = chart ?? start?.startChart ?? CHART_PICKS[0].symbol
  const kind = assetKind(current)
  const label = CHART_PICKS.find((p) => p.symbol === current)?.label ?? current
  const review = useMemo(() => {
    const n = Number(amount.replace(/\D/g, ''))
    if (!ready || !reviewed || n <= 0) return null
    const avg = monthlyAverages(txs, nowMs())
    return reviewPurchase({
      amount: n,
      free: summarizeMoney(accounts, pockets, loans).free,
      emergency: emergencySaved(goals, pockets),
      monthlyExpense: avg.expense,
      monthlyIncome: avg.income || income.typical || 0,
      flexible: isFlexible(income),
    })
  }, [ready, reviewed, amount, accounts, pockets, loans, goals, txs, income])

  const add = () => {
    const r = addWatch({ symbol, name, currency, price: Number(value.replace(',', '.')) })
    if (!r.ok) return setError(r.reason)
    setError('')
    setSymbol('')
    setName('')
    setValue('')
  }

  return (
    <SubPage title="Mercado">
      {start && <StartCard info={start} />}

      <section className="rise space-y-3" aria-label="Mercado en vivo">
        <div className="flex items-baseline justify-between">
          <h2 className="h-mark font-display text-base font-bold">En vivo ahora</h2>
          <span className="flex items-center gap-1.5 text-[11px] text-muted">
            <span className="size-2 animate-pulse rounded-full bg-income" aria-hidden /> Datos con retraso posible
          </span>
        </div>
        <TradingViewWidget kind="ticker-tape" config={{ symbols: TAPE, showSymbolLogo: true, displayMode: 'adaptive' }} height={78} />
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Elegir mercado">
          {CHART_PICKS.map((p) => (
            <button key={p.symbol} role="tab" aria-selected={current === p.symbol} onClick={() => setChart(p.symbol)} className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold ${current === p.symbol ? 'border-brand bg-brand/15 text-brand-soft' : 'border-line bg-surface text-muted'}`}>
              {p.label}
            </button>
          ))}
        </div>
        <TradingViewWidget kind="advanced-chart" config={{ symbol: current, interval: '15', timezone: 'America/Bogota', style: '1', allow_symbol_change: false, hide_side_toolbar: true, calendar: false, details: false }} height={380} />

        <div className="t-bar t-bar-tip p-3.5">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Info size={15} className="text-brand-soft" /> {ASSET_TIPS[kind].title}
          </p>
          <p className="mt-0.5 text-xs text-muted">{ASSET_TIPS[kind].body}</p>
        </div>

        <div className="flex gap-2">
          <input value={custom} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && goChart(custom)} placeholder="Otro: NASDAQ:MSFT" aria-label="Otro símbolo en formato BOLSA:SÍMBOLO" className={field} />
          <button onClick={() => goChart(custom)} disabled={!custom.trim()} className="min-h-11 shrink-0 rounded-md border border-line px-4 text-sm font-semibold disabled:opacity-40">
            Ver
          </button>
        </div>

        <button onClick={() => setBuying(true)} className="w-full rounded-lg bg-income py-3.5 font-display text-base font-bold text-white active:scale-[0.99]">
          Comprar {label} en otra app →
        </button>
        <p className="text-[11px] leading-snug text-muted">
          <b>Aquí no se opera.</b> Myfinance es para mirar y aprender: no compra, no vende ni te recomienda qué comprar, y no toca tu plata. Invertir puede hacerte perder dinero. Las gráficas las dibuja TradingView, un servicio externo que se conecta con tu navegador al abrir esta pantalla.
        </p>
      </section>

      {buying && (
        <Sheet title={`Comprar ${label}`} onClose={() => setBuying(false)}>
          <p className="text-sm text-muted">Myfinance <b>no opera</b>. Para comprar tienes que abrir cuenta y hacerlo en una de estas apps:</p>
          <ul className="mt-3 space-y-2">
            {brokersFor(kind).map((b) => (
              <li key={b.id}>
                <a href={b.url} target="_blank" rel="noopener noreferrer" className="t-bar flex min-h-11 items-center gap-3 p-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {b.name} <span className="text-xs font-normal text-muted">· {b.where === 'CO' ? 'Colombia' : 'Internacional'}</span>
                    </span>
                    <span className="block text-xs text-muted">{b.note}</span>
                  </span>
                  <ExternalLink size={16} className="shrink-0 text-muted" />
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Confirma que la plataforma sea de confianza y esté vigilada en su país (en Colombia, por la Superfinanciera). Invierte solo lo que puedas perder: antes, usa abajo “Revisa tus números”.</p>
        </Sheet>
      )}

      <section className="rise space-y-3">
        <h2 className="h-mark font-display text-base font-bold">Mi lista de seguimiento</h2>
        {list.length === 0 ? (
          <p className="text-sm text-muted">Aún no sigues nada. Agrega una acción y anota el precio que ves en tu comisionista.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {list.map((w) => {
              const age = priceAgeDays(w, nowMs())
              return (
                <li key={w.id} className="flex items-center gap-3 px-3.5 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">
                      {w.symbol} <span className="font-normal text-muted">{w.name}</span>
                    </span>
                    <span className={`block text-xs ${age > 7 ? 'text-warn' : 'text-muted'}`}>
                      {price(w)} · anotado {age === 0 ? 'hoy' : `hace ${age} d`}
                      {age > 7 && ' (puede estar viejo)'}
                    </span>
                    <span className="flex gap-4">
                      <button
                        onClick={() => {
                          goChart(w.symbol)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className="min-h-11 text-xs font-semibold text-brand-soft"
                      >
                        Ver gráfica
                      </button>
                      <a href={quoteUrl(w.symbol)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-xs font-semibold text-brand-soft">
                        Ver precio actual <ExternalLink size={12} />
                      </a>
                    </span>
                  </span>
                  <button
                    aria-label={`Actualizar precio de ${w.symbol}`}
                    onClick={() => {
                      const v = Number((prompt(`Precio actual de ${w.symbol} (${w.currency})`) ?? '').replace(',', '.'))
                      if (v > 0) updateWatchPrice(w.id, v)
                    }}
                    className="flex size-11 items-center justify-center rounded-full border border-line text-muted"
                  >
                    <RefreshCw size={16} />
                  </button>
                  <button aria-label={`Quitar ${w.symbol}`} onClick={() => confirm(`¿Quitar ${w.symbol} de tu lista?`) && removeWatch(w.id)} className="flex size-11 items-center justify-center rounded-full border border-line text-muted">
                    <Trash2 size={16} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}

        <div className="t-ink space-y-2 p-4">
          <div className="grid grid-cols-2 gap-2">
            <input value={symbol} onChange={(e) => setSymbol(e.target.value)} placeholder="Símbolo (AAPL)" aria-label="Símbolo" autoCapitalize="characters" className={field} />
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre (opcional)" aria-label="Nombre" maxLength={40} className={field} />
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Precio que ves" aria-label="Precio que ves en tu comisionista" inputMode="decimal" className={field} />
            <select value={currency} onChange={(e) => setCurrency(e.target.value as 'COP' | 'USD')} aria-label="Moneda del precio" className={field}>
              <option value="USD">Dólares (USD)</option>
              <option value="COP">Pesos (COP)</option>
            </select>
          </div>
          {error && <p className="t-bar t-bar-expense p-3 text-sm">{error}</p>}
          <button onClick={add} className="t-ink flex w-full items-center justify-center gap-2 py-3 font-display font-bold">
            <Plus size={17} /> Seguir
          </button>
          <p className="text-xs text-muted">Los precios los anotas tú, tal como los ves en tu comisionista. Se guardan solo en este teléfono.</p>
        </div>
      </section>

      <section className="rise space-y-3">
        <h2 className="h-mark font-display text-base font-bold">Antes de comprar, revisa tus números</h2>
        <p className="text-sm text-muted">Dime cuánto piensas poner y comparo con tu fondo de imprevistos, tus ingresos y lo que te queda libre.</p>
        <input
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value)
            setReviewed(false)
          }}
          placeholder="Monto en pesos"
          aria-label="Monto que piensas invertir, en pesos"
          inputMode="numeric"
          className={field}
        />
        <button onClick={() => setReviewed(true)} disabled={!ready || !Number(amount.replace(/\D/g, ''))} className="t-ink w-full py-3 font-display font-bold disabled:opacity-40">
          Revisar
        </button>
        {review && (
          <div className="space-y-2.5">
            <div className={`t-bar p-3.5 ${review.verdict === 'ok' ? 't-bar-tip' : review.verdict === 'wait' ? 't-bar-warn' : 't-bar-expense'}`}>
              <p className="font-display text-lg font-bold">{VERDICT_TEXT[review.verdict].title}</p>
              <p className="mt-1 text-sm leading-snug">{VERDICT_TEXT[review.verdict].body}</p>
            </div>
            {review.checks.map((c) => (
              <div key={c.id} className={`t-bar ${LEVEL_STYLE[c.level]} p-3`}>
                <p className="text-sm font-semibold">{c.title}</p>
                <p className="text-xs leading-snug text-muted">{c.detail}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rise space-y-3">
        <h2 className="h-mark font-display text-base font-bold">Comprar en…</h2>
        <p className="text-sm text-muted">Estos son comisionistas. Ahí es donde abres tu cuenta y compras: Myfinance no interviene. Antes de usar uno, confirma que esté vigilado por la Superintendencia Financiera (superfinanciera.gov.co).</p>
        <ul className="space-y-2">
          {BROKERS.map((b) => (
            <li key={b.id}>
              <a href={b.url} target="_blank" rel="noopener noreferrer" className="t-bar flex min-h-11 items-center gap-3 p-3.5 active:scale-[0.99]">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">
                    {b.name} <span className="text-xs font-normal text-muted">· {b.where === 'CO' ? 'Colombia' : 'Internacional'}</span>
                  </span>
                  <span className="block text-xs text-muted">{b.note}</span>
                </span>
                <ExternalLink size={16} className="shrink-0 text-muted" />
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted">Myfinance no tiene alianza ni recibe comisión de estos sitios. Desconfía de quien te prometa ganancias seguras.</p>
      </section>
    </SubPage>
  )
}
