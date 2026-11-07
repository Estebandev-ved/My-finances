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
const PRIVATE = ['Cada gasto, nota, foto o lugar', 'A quién le prestas y quién te debe', 'Cómo se llaman tus metas', 'Tus contraseñas: nadie las ve, ni yo']

/** Pantalla de consentimiento: la persona decide qué se comparte con el admin antes de usar la app. */
export function Consent({ name, onChoose }: { name: string; onChoose: (share: boolean, emailReminders: boolean) => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  // Viene prendido: ayuda a no olvidarse de anotar. Se ve y se puede apagar aquí mismo
  const [mail, setMail] = useState(true)
  const [error, setError] = useState('')

  const choose = async (share: boolean) => {
    setBusy(true)
    setError('')
    try {
      setHabitConsent(share)
      await onChoose(share, mail)
    } catch {
      setError('No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.')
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
        Esta app la estamos armando entre amigos y queremos que sirva de verdad para ahorrar. Por eso te pedimos una mano: <b className="text-ink">tú decides</b> si sumas tus números al grupo. Si cambias de opinión, lo apagas en Más → Ajustes y se borra lo compartido.
      </p>

      <section className="mt-5 rounded-2xl border border-income/30 bg-surface p-4">
        <h2 className="flex items-center gap-2 font-display text-sm font-bold text-income">
          <Eye size={16} /> Si cuentas conmigo, se suma esto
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
          Con los números de todos armamos estadísticas del grupo para ver si la app de verdad ayuda a ahorrar y a mejorar los hábitos. Yo, como admin, veo tus cifras con tu nombre para poder ayudarte. Hacia afuera, esas estadísticas salen <b className="text-ink">siempre anónimas y juntas</b>, nunca con tu nombre ni tus movimientos, y más adelante podríamos mostrarlas a aliados (por ejemplo bancos o fintechs) que quieran apoyar la educación financiera.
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
        <button onClick={() => void choose(true)} disabled={busy} className="w-full rounded-2xl bg-brand py-3.5 font-display font-bold text-white disabled:opacity-60">
          Sí, cuenten conmigo
        </button>
        <button onClick={() => void choose(false)} disabled={busy} className="w-full rounded-2xl bg-elevated py-3.5 text-sm font-semibold disabled:opacity-60">
          Prefiero mantenerlo privado
        </button>
      </div>
    </div>
  )
}
