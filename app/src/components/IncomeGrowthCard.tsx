import { ChevronDown, TrendingUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNow } from '../lib/clock'
import type { Tx } from '../lib/db'
import { formatCop } from '../lib/format'
import { analyzeIncome, humanSpan, saveIn3Years, WINDOW_TEXT } from '../lib/incomeGrowth'

/**
 * "Tus ingresos y tus próximos 3 años" en el Inicio. Cerrada, una línea; abierta, cuánto han cambiado tus ingresos,
 * cuánto sumarías en 3 años con lo que ganas hoy y, si tu ingreso subió mucho, cuánto tiempo te tomaba antes ganar lo de hoy.
 * Es una simulación en pesos de hoy: no promete nada ni recomienda inversiones.
 */
export function IncomeGrowthCard({ txs, mask }: { txs: Pick<Tx, 'type' | 'amount' | 'date'>[]; mask: (t: string) => string }) {
  const clock = useNow()
  const [open, setOpen] = useState(false)
  const a = useMemo(() => analyzeIncome(txs, clock), [txs, clock])
  if (!a) return null

  const pct = Math.round(a.change * 100)
  const trend = a.lowData ? 'Aún pocos meses para comparar' : pct >= 3 ? `Tus ingresos subieron ${pct} %` : pct <= -3 ? `Tus ingresos bajaron ${Math.abs(pct)} %` : 'Tus ingresos se mantienen'
  const growing = a.monthlyGrowth > 0.002
  const m = a.milestone

  return (
    <section className="rise t-bar">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 p-3.5 text-left active:scale-[0.99]">
        <TrendingUp size={22} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold leading-tight">{trend}</span>
          <span className="block text-xs text-muted">{open ? 'Toca para cerrar' : `En 3 años, con lo de hoy: ${mask(formatCop(a.flat3y))}`}</span>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-3 border-t border-line/60 p-3.5 pt-3">
          {!a.lowData && (
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-elevated p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Antes · al mes</p>
                <p className="tabular text-base font-bold">{mask(formatCop(a.before))}</p>
              </div>
              <div className="rounded-xl bg-elevated p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">Ahora · al mes</p>
                <p className="tabular text-base font-bold">{mask(formatCop(a.now))}</p>
              </div>
            </div>
          )}

          {m && (
            <div className="rounded-xl bg-brand/10 p-3">
              <p className="text-sm font-semibold leading-snug">
                Lo que ganaste en {WINDOW_TEXT[m.window]} ({mask(formatCop(m.amount))}) antes te tomaba {humanSpan(m.oldMonths)}.
              </p>
              <p className="mt-0.5 text-xs text-ink/80">Mira cuánto ha cambiado tu plata. Cuídala y haz que trabaje para ti.</p>
            </div>
          )}

          <div>
            <p className="text-sm font-semibold">Tus próximos 3 años</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink/80">
              Si sigues ganando {mask(formatCop(a.typical))} al mes, entrarían <b className="tabular text-ink">{mask(formatCop(a.flat3y))}</b>.
              {growing && (
                <>
                  {' '}
                  Si tu ingreso sigue creciendo a tu ritmo (hasta un {Math.round(a.monthlyGrowth * 1000) / 10} % al mes como máximo), serían <b className="tabular text-ink">{mask(formatCop(a.growing3y))}</b>.
                </>
              )}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold">Y si apartas una parte cada mes, en 3 años:</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2 text-center">
              {[0.1, 0.2, 0.3].map((p) => (
                <div key={p} className="rounded-xl bg-elevated p-2">
                  <p className="text-[10px] font-semibold text-muted">{p * 100} %</p>
                  <p className="tabular text-sm font-bold">{mask(formatCop(saveIn3Years(a.typical, p)))}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] leading-snug text-muted">
            {a.lowData ? 'Tienes pocos meses anotados: cuanto más registres, más real será esta lectura. ' : ''}
            Es una simulación con tus datos, en pesos de hoy (sin inflación ni intereses). No es una promesa ni una recomendación de inversión.
          </p>
        </div>
      )}
    </section>
  )
}
