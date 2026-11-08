import { Check, Landmark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { freeAfterDebts, type DebtReserve } from '../lib/debtReserve'
import { formatCop } from '../lib/format'

const day = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })

/**
 * "Para tus deudas": cuánto hay que apartar en este periodo para pagar las cuotas, cuánto falta, y lo que queda libre
 * después. Responde a "¿cuánto me toca sacar para deudas antes de gastar el resto?". Sin regaños: solo el número.
 */
export function DebtReserveCard({ reserve, free, word, mask }: { reserve: DebtReserve; free: number; word: string; mask: (text: string) => string }) {
  if (!reserve.items.length) return null
  const left = freeAfterDebts(free, reserve)
  const paidAll = reserve.pending === 0
  const pct = reserve.total > 0 ? ((reserve.total - reserve.pending) / reserve.total) * 100 : 100
  const thisPeriod = word === 'mes' ? 'este mes' : `esta ${word}`

  return (
    <section className="rise t-ink p-4" aria-label="Para tus deudas">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-elevated text-brand-soft">
          {paidAll ? <Check size={20} strokeWidth={3} className="text-income" /> : <Landmark size={20} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-bold leading-tight">{paidAll ? `Tus deudas de ${thisPeriod} están al día` : `Aparta ${mask(formatCop(reserve.pending))} para deudas`}</h3>
          <p className="mt-0.5 text-xs text-muted">
            {paidAll ? `Pagaste ${mask(formatCop(reserve.total))}.` : `De ${mask(formatCop(reserve.total))} que toca pagar ${thisPeriod}${reserve.total !== reserve.pending ? `, ya llevas ${mask(formatCop(reserve.total - reserve.pending))}` : ''}.`}
          </p>
        </div>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-elevated" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="Deudas pagadas del periodo">
        <div className="h-full rounded-full bg-income transition-all duration-700" style={{ width: `${Math.max(3, pct)}%` }} />
      </div>

      <ul className="mt-3 divide-y divide-line">
        {reserve.items.slice(0, 4).map((i) => (
          <li key={i.debtId} className="flex items-center gap-2 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate">
              {i.name}
              <span className="ml-1.5 text-xs text-muted">{i.dueAt ? day.format(i.dueAt) : 'aprox.'}</span>
            </span>
            {i.left === 0 ? (
              <span className="flex items-center gap-1 text-xs font-semibold text-income">
                <Check size={13} strokeWidth={3} /> Pagada
              </span>
            ) : (
              <span className="tabular font-semibold">{mask(formatCop(i.left))}</span>
            )}
          </li>
        ))}
      </ul>
      {reserve.items.length > 4 && <p className="text-xs text-muted">y {reserve.items.length - 4} más en Patrimonio</p>}

      <p className={`mt-2 rounded-xl p-3 text-sm ${left >= 0 ? 'bg-income/10' : 'bg-warn/10'}`}>
        {left >= 0 ? (
          <>
            Después de eso, te quedan libres <b className="tabular text-income">{mask(formatCop(left))}</b>.
          </>
        ) : (
          <>
            Con lo que tienes libre hoy te faltan <b className="tabular text-warn">{mask(formatCop(-left))}</b> para cubrir tus cuotas. Con calma: ve pagando por partes.
          </>
        )}
      </p>

      {!paidAll && (
        <Link to="/mas/patrimonio" className="mt-2 flex min-h-11 items-center text-sm font-semibold text-brand-soft">
          Pagar o abonar →
        </Link>
      )}
    </section>
  )
}
