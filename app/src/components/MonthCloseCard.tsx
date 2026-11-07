import { CalendarCheck, TrendingDown, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { nowMs } from '../lib/clock'
import type { Tx } from '../lib/db'
import { formatCop } from '../lib/format'
import { monthClose, monthName } from '../lib/monthClose'

const seenKey = (month: string) => `myfinance:month-close:${month}`

/** Los primeros días del mes: cómo cerraste el mes que pasó frente al anterior. */
export function MonthCloseCard({ txs, mask }: { txs: Pick<Tx, 'type' | 'amount' | 'date' | 'category'>[]; mask: (t: string) => string }) {
  const close = useMemo(() => monthClose(txs, nowMs()), [txs])
  const [hidden, setHidden] = useState(() => {
    try {
      return !!close && localStorage.getItem(seenKey(close.last.key)) === '1'
    } catch {
      return false
    }
  })
  if (!close || hidden) return null
  const { last, net, expenseChange } = close
  const good = net >= 0
  const Trend = expenseChange !== null && expenseChange > 0 ? TrendingUp : TrendingDown

  return (
    <section className="rise t-sticker p-4" aria-label={`Cierre de ${monthName(last.key)}`}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand-soft">
          <CalendarCheck size={20} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wider text-muted">ASÍ CERRASTE {monthName(last.key).toUpperCase()}</p>
          <p className={`tabular font-display text-xl font-bold ${good ? 'text-income' : 'text-expense'}`}>
            {good ? 'Te sobraron ' : 'Te pasaste por '}
            {mask(formatCop(Math.abs(net)))}
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm text-muted">
        <li>
          Entraron <b className="tabular text-ink">{mask(formatCop(last.income))}</b> y gastaste <b className="tabular text-ink">{mask(formatCop(last.expense))}</b>.
        </li>
        {last.topCategory && (
          <li>
            Donde más se fue: <b className="text-ink">{last.topCategory}</b> ({mask(formatCop(last.topAmount))}).
          </li>
        )}
        {expenseChange !== null && (
          <li className="flex items-center gap-1.5">
            <Trend size={14} className={expenseChange > 0 ? 'text-expense' : 'text-income'} />
            {expenseChange === 0 ? 'Gastaste igual que el mes anterior.' : `Gastaste ${Math.abs(expenseChange)} % ${expenseChange > 0 ? 'más' : 'menos'} que el mes anterior.`}
          </li>
        )}
      </ul>
      <div className="mt-3 flex items-center gap-4 text-xs font-semibold">
        <Link to="/mas/reportes" className="inline-flex min-h-11 items-center text-brand-soft">
          Ver reportes
        </Link>
        <button
          className="min-h-11 text-muted"
          onClick={() => {
            try {
              localStorage.setItem(seenKey(last.key), '1')
            } catch {
              /* sin almacenamiento */
            }
            setHidden(true)
          }}
        >
          Listo, ya lo vi
        </button>
      </div>
    </section>
  )
}
