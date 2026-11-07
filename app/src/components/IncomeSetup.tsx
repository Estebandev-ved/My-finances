import { Check } from 'lucide-react'
import { CYCLES, INCOME_KINDS, SPLITS, type Cycle, type IncomeKind, type IncomeProfile } from '../lib/income'
import { formatCop } from '../lib/format'

const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
const select = 'rounded-xl border border-line bg-elevated px-3 py-2.5 text-sm outline-none focus:border-brand'
const dayOptions = Array.from({ length: 31 }, (_, i) => i + 1)

const dayLabel = (d: number) => (d === 31 ? 'El último día del mes' : `El día ${d}`)

/**
 * "Cómo te entra la plata": de dónde viene, cada cuánto llega, cuánto más o menos y cómo repartirla.
 * Con esto la app arma tu ciclo de pago, tus consejos y tu reparto. Se usa en la bienvenida y en Mi ingreso.
 */
export function IncomeSetup({ value, onChange }: { value: IncomeProfile; onChange: (p: IncomeProfile) => void }) {
  const set = (patch: Partial<IncomeProfile>) => onChange({ ...value, ...patch })

  const toggleKind = (k: IncomeKind) => set({ kinds: value.kinds.includes(k) ? value.kinds.filter((x) => x !== k) : [...value.kinds, k] })

  const setCycle = (cycle: Cycle) => set({ cycle, payDays: cycle === 'weekly' ? [5] : cycle === 'biweekly' ? [15, 31] : [value.payDays[0] && value.payDays[0] <= 31 ? value.payDays[0] : 1] })

  const setDay = (i: number, n: number) => {
    const next = [...value.payDays]
    next[i] = n
    set({ payDays: next })
  }

  const typical = value.typical ?? 0

  return (
    <div className="space-y-5">
      <section>
        <h2 className="font-display text-sm font-bold">¿De dónde te entra la plata?</h2>
        <p className="text-xs text-muted">Puedes elegir más de una.</p>
        <div className="mt-2 grid grid-cols-1 gap-2" role="group" aria-label="De dónde te entra la plata">
          {INCOME_KINDS.map((k) => {
            const on = value.kinds.includes(k.id)
            return (
              <button key={k.id} onClick={() => toggleKind(k.id)} aria-pressed={on} className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-colors ${on ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
                <span className={`flex size-6 shrink-0 items-center justify-center rounded-lg border-2 ${on ? 'border-brand bg-brand text-white' : 'border-line'}`}>{on && <Check size={15} strokeWidth={3} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{k.label}</span>
                  <span className="block text-xs text-muted">{k.hint}</span>
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <section>
        <h2 className="font-display text-sm font-bold">¿Cada cuánto te llega?</h2>
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Cada cuánto te llega la plata">
          {CYCLES.map((c) => (
            <button key={c.id} role="radio" aria-checked={value.cycle === c.id} onClick={() => setCycle(c.id)} className={`rounded-2xl border p-3 text-left transition-colors ${value.cycle === c.id ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
              <span className="block text-sm font-semibold">{c.label}</span>
              <span className="block text-xs text-muted">{c.hint}</span>
            </button>
          ))}
        </div>

        {value.cycle === 'monthly' && (
          <label className="mt-3 block text-xs text-muted">
            ¿Qué día te pagan?
            <select value={value.payDays[0]} onChange={(e) => setDay(0, Number(e.target.value))} className={`${select} mt-1 w-full`}>
              {dayOptions.map((d) => (
                <option key={d} value={d}>
                  {dayLabel(d)}
                </option>
              ))}
            </select>
          </label>
        )}
        {value.cycle === 'biweekly' && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[0, 1].map((i) => (
              <label key={i} className="block text-xs text-muted">
                {i === 0 ? 'Primera quincena' : 'Segunda quincena'}
                <select value={value.payDays[i]} onChange={(e) => setDay(i, Number(e.target.value))} className={`${select} mt-1 w-full`}>
                  {dayOptions.map((d) => (
                    <option key={d} value={d}>
                      {dayLabel(d)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {value.cycle === 'weekly' && (
          <label className="mt-3 block text-xs text-muted">
            ¿Qué día de la semana te pagan?
            <select value={value.payDays[0]} onChange={(e) => setDay(0, Number(e.target.value))} className={`${select} mt-1 w-full`}>
              {WEEKDAYS.map((d, i) => (
                <option key={d} value={i}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        )}
        {value.cycle === 'irregular' && <p className="mt-3 rounded-xl bg-elevated p-3 text-xs text-muted">Sin problema: contamos tu mes de calendario y te ayudamos a repartir cada ingreso apenas te llegue.</p>}
      </section>

      <section>
        <h2 className="font-display text-sm font-bold">¿Cuánto te entra, más o menos, cada vez? <span className="text-xs font-normal text-muted">(opcional)</span></h2>
        <input
          value={typical ? formatCop(typical) : ''}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, '') || 0)
            set({ typical: n > 0 ? n : null })
          }}
          inputMode="numeric"
          placeholder="$ 0"
          aria-label="Cuánto te entra por ciclo"
          className="tabular mt-2 w-full rounded-xl border border-line bg-elevated px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-brand"
        />
        <p className="mt-1 text-xs text-muted">Sirve para armar tus consejos mientras no tengas movimientos. Después usamos los reales.</p>
      </section>

      <section>
        <h2 className="font-display text-sm font-bold">¿Cómo repartes cada ingreso?</h2>
        <p className="text-xs text-muted">Necesidades · gustos · ahorro. Cuando te entre plata te mostramos cuánto va para cada lado.</p>
        <div className="mt-2 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Reparto del ingreso">
          {SPLITS.map((s) => {
            const on = s.split.needs === value.split.needs && s.split.wants === value.split.wants && s.split.save === value.split.save
            return (
              <button key={s.id} role="radio" aria-checked={on} onClick={() => set({ split: s.split })} className={`rounded-2xl border p-3 text-left transition-colors ${on ? 'border-brand bg-brand/10' : 'border-line bg-surface'}`}>
                <span className="tabular block font-display text-base font-bold">{s.label}</span>
                <span className="block text-xs text-muted">{s.hint}</span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
