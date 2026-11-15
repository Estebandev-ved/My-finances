import { Eye, Lock, MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Avatar } from '../components/Character'
import { LegalLink } from '../components/LegalSheet'
import { setHabitConsent } from '../lib/consent'

const SHARED = [
  'Cuánta plata tienes en total y qué porcentaje lograste ahorrar este mes',
  'Cuánto entró y cuánto salió en el mes (el total, no cada gasto)',
  'Cómo vas con tus metas, en porcentaje',
  'Qué tanto usas la app: tu nivel, tu racha, cada cuánto anotas y cuánto tiempo y a qué horas la usas (sin saber qué ves ni tus montos)',
  'Tu ocupación (la de tu avatar), solo para comparar grupos parecidos',
  'Ventas y ganancia de tus negocios del mes, si tienes',
  'La última vez que abriste la app',
]
const PRIVATE = ['Cada gasto, nota, foto o lugar', 'A quién le prestas y quién te debe', 'Cómo se llaman tus metas', 'Tus contraseñas: nadie las ve, ni nosotros']

/** Pantalla de consentimiento: la persona decide qué se comparte con el admin antes de usar la app. */
export function Consent({ name, onChoose }: { name: string; onChoose: (share: boolean, emailReminders: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  // Viene prendido: ayuda a no olvidarse de anotar. Se ve y se puede apagar aquí mismo
  const [mail, setMail] = useState(true)
  const [error, setError] = useState('')

  // Aceptar los términos es la condición para usar la app: sin los datos no hay consejos a la medida
  const accept = async () => {
    setBusy(true)
    setError('')
    try {
      setHabitConsent(true)
      await onChoose(true, mail)
    } catch (e) {
      const code = typeof e === 'object' && e && 'code' in e ? String((e as { code: unknown }).code) : ''
      if (typeof navigator !== 'undefined' && !navigator.onLine) setError('No hay internet en este momento. Conéctate al wifi o a tus datos e inténtalo de nuevo.')
      else if (code.includes('permission-denied')) setError('Tu cuenta no tiene permiso para guardar. Cierra sesión, entra de nuevo y, si sigue igual, escríbenos con este código: permission-denied.')
      else if (code.includes('unavailable') || code.includes('network') || code.includes('deadline')) setError('No se pudo conectar con el servidor. Revisa tu internet e inténtalo de nuevo.')
      else setError(`No se pudo guardar${code ? ` (código: ${code})` : e instanceof Error ? ` (${e.message.slice(0, 80)})` : ''}. Inténtalo de nuevo; si sigue, avísanos con ese texto.`)
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 24px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
      <div className="flex items-center gap-3">
        <Avatar name="rufo" size={56} />
        <h1 className="font-display text-2xl font-bold leading-tight">Antes de empezar, {name.split(' ')[0]}</h1>
      </div>
      <p className="mt-4 text-sm text-muted">
        Myfinance te da mejores consejos según <b className="text-ink">tus datos</b>. Por eso, <b className="text-ink">para usarla necesitas aceptar estos términos</b>. Tus movimientos siguen siendo solo tuyos.
      </p>

      <section className="mt-5 rounded-2xl border border-income/30 bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-income">
          <Eye size={16} /> Al aceptar, se suma esto
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">
          {SHARED.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="mt-3 rounded-2xl border border-line bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold">
          <Lock size={16} className="text-brand-soft" /> Esto es solo tuyo, siempre
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">
          {PRIVATE.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="mt-3 rounded-2xl border border-brand/30 bg-surface p-4">
        <h2 className="font-display text-sm font-bold">¿Para qué lo usamos?</h2>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Con los números de todos armamos estadísticas para saber si la app ayuda a ahorrar y para darte mejores consejos. Hacia afuera salen <b className="text-ink">siempre anónimas y juntas</b>, nunca con tu nombre ni tus movimientos.
        </p>
      </section>

      <button
        role="switch"
        aria-checked={mail}
        onClick={() => setMail(!mail)}
        className="mt-3 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-4 text-left"
      >
        <MailCheck size={18} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-bold">Recordatorios por correo</span>
          <span className="block text-xs text-muted">Hasta 3 al día para que registres tu día, más alertas de presupuesto y un resumen semanal. Los apagas cuando quieras en Ajustes.</span>
        </span>
        <span className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${mail ? 'bg-income' : 'bg-line'}`}>
          <span className={`size-5 rounded-full bg-white transition-transform ${mail ? 'translate-x-5' : ''}`} />
        </span>
      </button>

      {error && (
        <p role="alert" className="mt-3 text-sm text-expense">
          {error}
        </p>
      )}

      <div className="mt-4 text-center text-[11px] text-muted">
        Todo esto está explicado completo en <LegalLink />.
      </div>

      <div className="mt-auto space-y-2 pt-6">
        <button onClick={() => void accept()} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 font-display font-bold text-white disabled:opacity-60">
          Acepto los términos y empiezo
        </button>
        <p className="text-center text-[11px] text-muted">Sin aceptar no podemos darte consejos a tu medida, así que no se puede usar la app.</p>
      </div>
    </div>
  )
}
