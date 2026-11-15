import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, TrendingUp } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { nowMs, todayIso } from '../lib/clock'
import { db } from '../lib/db'
import { isFlexible, useIncome } from '../lib/income'
import { emergencySaved, marketStage, monthlyAverages } from '../lib/market'
import { cachedNews, freshNews, lessonLink, loadNews, type NewsItem } from '../lib/marketNews'
import { changeVsPrevious, countMarketOpen, isHidden, loadHistory, marketIdea, recordRate, saveHistory, setHidden } from '../lib/marketToday'
import { summarizeMoney } from '../lib/money'
import { useFx } from '../lib/rates'

const pesos = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n))

/**
 * "Mercado hoy" en el Inicio. Cerrada es una sola línea con el dólar; abierta, una idea educativa según tu colchón.
 * Es calmada a propósito: sin rojo/verde de alarma, sin avisos push y se puede ocultar. La app no opera ni recomienda comprar.
 */
export function MarketTodayCard() {
  const fx = useFx()
  const income = useIncome()
  const accounts = useLiveQuery(() => db.accounts.toArray())
  const pockets = useLiveQuery(() => db.pockets.toArray())
  const loans = useLiveQuery(() => db.loans.toArray())
  const goals = useLiveQuery(() => db.goals.toArray())
  const txs = useLiveQuery(() => db.transactions.toArray())
  const [open, setOpen] = useState(false)
  const [hidden, setHiddenState] = useState(isHidden)
  const [saved] = useState(loadHistory)
  const [news, setNews] = useState<NewsItem[]>(cachedNews)

  // Titulares del equipo: primero lo guardado (al instante) y luego, como mucho una vez por hora, lo nuevo
  useEffect(() => {
    let alive = true
    void loadNews().then((n) => alive && setNews(n))
    return () => {
      alive = false
    }
  }, [])
  const headlines = freshNews(news, nowMs())

  // Guardamos el precio de cada día para poder decir "subió/bajó frente a ayer"
  useEffect(() => {
    if (fx.rate) saveHistory(recordRate(loadHistory(), todayIso(), fx.rate))
  }, [fx.rate, fx.at])

  const idea = useMemo(() => {
    if (!accounts || !pockets || !loans || !goals || !txs) return null
    const avg = monthlyAverages(txs, nowMs())
    return marketIdea(marketStage({ free: summarizeMoney(accounts, pockets, loans).free, emergency: emergencySaved(goals, pockets), monthlyExpense: avg.expense, flexible: isFlexible(income) }))
  }, [accounts, pockets, loans, goals, txs, income])

  if (hidden || !fx.rate) return null
  const change = changeVsPrevious(saved, todayIso(), fx.rate)

  return (
    <section className="rise t-bar">
      <button
        onClick={() => {
          if (!open) countMarketOpen()
          setOpen((o) => !o)
        }}
        aria-expanded={open}
        className="flex w-full items-center gap-3 p-3.5 text-left active:scale-[0.99]"
      >
        <TrendingUp size={22} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">
            Dólar hoy · {pesos(fx.rate)}
            {change && Math.abs(change.pct) >= 0.05 && <span className="font-normal text-muted"> · {change.diff > 0 ? '▲' : '▼'} {Math.abs(change.pct).toFixed(1).replace('.', ',')} % frente a ayer</span>}
          </span>
          <span className="block text-xs text-muted">{open ? 'Toca para cerrar' : 'Toca para ver qué significa para ti'}</span>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line/60 p-3.5 pt-3">
          {idea && (
            <div>
              <p className="text-sm font-semibold">{idea.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink/80">{idea.body}</p>
            </div>
          )}
          {headlines.map((n) => {
            const lesson = lessonLink(n)
            return (
              <div key={n.id} className="rounded-xl bg-elevated p-3">
                <p className="text-sm font-semibold leading-tight">{n.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-ink/80">{n.summary}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-brand-soft">
                  {lesson && <Link to={lesson}>Explícamelo en 1 minuto</Link>}
                  {n.url && (
                    <a href={n.url} target="_blank" rel="noopener noreferrer">
                      Leer en {n.source || 'la fuente'}
                    </a>
                  )}
                </div>
              </div>
            )
          })}
          <p className="text-[11px] leading-snug text-muted">Es solo educativo: no es una recomendación de inversión ni una oferta. Las tasas son de ejemplo y lo real puede ser distinto. La app no opera ni toca tu plata.</p>
          <div className="flex items-center justify-between gap-3">
            <Link to="/mas/mercado" className="text-xs font-semibold text-brand-soft">
              Ver el Mercado
            </Link>
            <button
              onClick={() => {
                setHidden(true)
                setHiddenState(true)
              }}
              className="text-xs text-muted underline"
            >
              No mostrar más
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
