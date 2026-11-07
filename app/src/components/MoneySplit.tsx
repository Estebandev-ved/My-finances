import { AlertTriangle, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatCop } from '../lib/format'
import type { MoneySummary } from '../lib/money'

/** "¿Dónde está tu plata?": el patrimonio repartido entre lo libre, lo apartado, lo del negocio y lo invertido. */
export function MoneySplit({ money, mask }: { money: MoneySummary; mask: (text: string) => string }) {
  const rows = [
    { label: 'Libre para gastar', hint: 'Tus cuentas menos lo apartado', value: money.free, color: 'bg-income', text: money.free < 0 ? 'text-expense' : 'text-income' },
    { label: 'Apartada en bolsillos', hint: 'Ahorros con destino', value: money.reserved, color: 'bg-brand-soft', text: 'text-ink' },
    { label: 'Del negocio', hint: 'Cuentas marcadas como del negocio', value: money.business, color: 'bg-warn', text: 'text-ink' },
    { label: 'Invertida y prestada', hint: 'Cripto y préstamos', value: money.invested, color: 'bg-line', text: 'text-ink' },
  ].filter((r) => r.value !== 0 || r.label === 'Libre para gastar')

  const positive = rows.filter((r) => r.value > 0)
  const sum = positive.reduce((s, r) => s + r.value, 0)

  return (
    <section className="rise rounded-2xl border border-line bg-surface p-4" aria-label="Dónde está tu plata">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold">¿Dónde está tu plata?</h2>
        <Link to="/ahorro" className="flex min-h-11 items-center gap-0.5 text-xs font-semibold text-brand-soft">
          Ordenar <ChevronRight size={14} />
        </Link>
      </div>

      {sum > 0 && (
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-elevated" role="img" aria-label="Reparto de tu plata">
          {positive.map((r) => (
            <div key={r.label} className={r.color} style={{ width: `${(r.value / sum) * 100}%` }} />
          ))}
        </div>
      )}

      <ul className="mt-3 space-y-2.5">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2.5">
            <span className={`size-2.5 shrink-0 rounded-full ${r.color}`} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{r.label}</span>
              <span className="block text-xs text-muted">{r.hint}</span>
            </span>
            <span className={`tabular text-sm font-semibold ${r.text}`}>{mask(formatCop(r.value))}</span>
          </li>
        ))}
      </ul>

      {money.unassigned > 0 && (
        <Link to="/mas/presupuesto" className="mt-3 flex items-start gap-2 rounded-xl bg-warn/10 p-2.5 text-xs text-warn">
          <AlertTriangle size={14} className="mt-px shrink-0" />
          <span>
            Tienes {formatCop(money.unassigned)} apartados sin decir en qué cuenta están. Toca para asignarlos.
          </span>
        </Link>
      )}
      {money.overReserved && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-expense/10 p-2.5 text-xs text-expense">
          <AlertTriangle size={14} className="mt-px shrink-0" />
          <span>Apartaste más de lo que hay en alguna cuenta. Revisa el saldo de la cuenta o saca plata del bolsillo.</span>
        </p>
      )}
    </section>
  )
}
