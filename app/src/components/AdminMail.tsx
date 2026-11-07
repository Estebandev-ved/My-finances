import { addDoc, collection, deleteDoc, doc, limit, onSnapshot, orderBy, query, serverTimestamp, type Timestamp } from 'firebase/firestore'
import { BellRing, CheckCheck, Clock, Mail, Send, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fs } from '../lib/firebase'

type Audience = 'me' | 'reminders' | 'all'

interface OutboxDoc {
  id: string
  subject: string
  body: string
  audience: Audience
  channel?: 'email' | 'push'
  status: 'pending' | 'sending' | 'sent'
  sent?: number
  createdAt?: Timestamp | null
}

const AUDIENCES: { id: Audience; label: string; hint: string }[] = [
  { id: 'me', label: 'Solo a mí', hint: 'Para probar cómo se ve' },
  { id: 'reminders', label: 'Quienes activaron correos', hint: 'Los que aceptaron recibir recordatorios' },
  { id: 'all', label: 'Todos los amigos', hint: 'Todos los que ya entraron con invitación' },
]
const audienceLabel = (a: Audience) => AUDIENCES.find((x) => x.id === a)?.label ?? a
const SUBJECT_MAX = 120
const BODY_MAX = 3000

/** Panel del admin para mandar un correo a los amigos. Sale en la siguiente ronda del servicio de envío (unos minutos). */
export function AdminMail() {
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [audience, setAudience] = useState<Audience>('me')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [history, setHistory] = useState<OutboxDoc[]>([])
  const [pushBusy, setPushBusy] = useState(false)

  useEffect(
    () =>
      onSnapshot(
        query(collection(fs, 'outbox'), orderBy('createdAt', 'desc'), limit(6)),
        (s) => setHistory(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OutboxDoc, 'id'>) }))),
        () => undefined,
      ),
    [],
  )

  const ready = subject.trim().length > 2 && body.trim().length > 5
  // Un envío masivo pide una segunda confirmación; la prueba a ti mismo, no
  const needsConfirm = audience !== 'me'

  const send = async () => {
    if (!ready || busy) return
    if (needsConfirm && !confirming) {
      setConfirming(true)
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      await addDoc(collection(fs, 'outbox'), { subject: subject.trim(), body: body.trim(), audience, status: 'pending', createdAt: serverTimestamp() })
      setSubject('')
      setBody('')
      setConfirming(false)
      setMessage({ ok: true, text: 'En cola. Saldrá en la próxima ronda del servicio de envío (hasta ~30 min).' })
    } catch {
      setMessage({ ok: false, text: 'No se pudo guardar. Revisa tu conexión.' })
    } finally {
      setBusy(false)
    }
  }

  const announceUpdate = async () => {
    setPushBusy(true)
    setMessage(null)
    try {
      await addDoc(collection(fs, 'outbox'), { channel: 'push', subject: 'Hay una versión nueva de Myfinance', body: 'Ábrela para actualizar y ver las mejoras.', audience: 'all', status: 'pending', createdAt: serverTimestamp() })
      setMessage({ ok: true, text: 'Aviso en cola: les llega al celular en la próxima ronda (hasta ~30 min).' })
    } catch {
      setMessage({ ok: false, text: 'No se pudo guardar. Revisa tu conexión.' })
    } finally {
      setPushBusy(false)
    }
  }

  return (
    <section className="rise rounded-3xl border border-line bg-surface p-4">
      <div className="mb-4 rounded-2xl bg-elevated p-3">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold">
          <BellRing size={15} className="text-brand-soft" /> Avisar que hay una versión nueva
        </h3>
        <p className="mt-1 text-xs text-muted">Manda una notificación al celular de quienes activaron los avisos, para que abran la app y se actualice.</p>
        <button onClick={() => void announceUpdate()} disabled={pushBusy} className="mt-2 w-full rounded-xl bg-brand py-2.5 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-60">
          {pushBusy ? 'Guardando…' : 'Enviar aviso de actualización'}
        </button>
      </div>

      <h2 className="flex items-center gap-2 font-display text-base font-bold">
        <Mail size={16} className="text-brand-soft" /> Enviar un correo
      </h2>
      <p className="mt-1 text-xs text-muted">Avisos, novedades o un empujón para que usen la app. Cada persona lo recibe con su nombre.</p>

      <fieldset className="mt-3 space-y-1.5">
        <legend className="sr-only">Para quién</legend>
        {AUDIENCES.map((a) => (
          <label key={a.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${audience === a.id ? 'border-brand bg-brand/10' : 'border-line bg-elevated'}`}>
            <input
              type="radio"
              name="audience"
              checked={audience === a.id}
              onChange={() => {
                setAudience(a.id)
                setConfirming(false)
              }}
              className="accent-brand"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{a.label}</span>
              <span className="block text-xs text-muted">{a.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <label htmlFor="mail-subject" className="mt-3 block text-xs font-semibold text-muted">
        Asunto
      </label>
      <input
        id="mail-subject"
        value={subject}
        maxLength={SUBJECT_MAX}
        onChange={(e) => {
          setSubject(e.target.value)
          setConfirming(false)
        }}
        placeholder="Ej: Ya puedes ver tu resumen semanal"
        className="mt-1 w-full rounded-xl border border-line bg-elevated px-3.5 py-3 text-sm outline-none placeholder:text-muted focus:border-brand"
      />

      <label htmlFor="mail-body" className="mt-3 block text-xs font-semibold text-muted">
        Mensaje
      </label>
      <textarea
        id="mail-body"
        value={body}
        maxLength={BODY_MAX}
        rows={6}
        onChange={(e) => {
          setBody(e.target.value)
          setConfirming(false)
        }}
        placeholder="Escribe aquí. Los saltos de línea se respetan."
        className="mt-1 w-full resize-none rounded-xl border border-line bg-elevated px-3.5 py-3 text-sm outline-none placeholder:text-muted focus:border-brand"
      />
      <p className="mt-1 text-right text-xs text-muted">
        {body.length}/{BODY_MAX}
      </p>

      {message && (
        <p role="status" className={`mt-2 text-sm ${message.ok ? 'text-income' : 'text-expense'}`}>
          {message.text}
        </p>
      )}

      <button
        onClick={() => void send()}
        disabled={!ready || busy}
        className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold text-white active:scale-[0.98] disabled:opacity-50 ${confirming ? 'bg-expense' : 'bg-brand'}`}
      >
        <Send size={15} />
        {busy ? 'Guardando…' : confirming ? `Confirmar: enviar a «${audienceLabel(audience)}»` : 'Enviar correo'}
      </button>
      {confirming && (
        <button onClick={() => setConfirming(false)} className="mt-2 w-full py-2 text-xs font-semibold text-muted">
          Cancelar
        </button>
      )}

      {history.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-semibold text-muted">Últimos envíos</h3>
          <ul className="mt-1 divide-y divide-line">
            {history.map((h) => (
              <li key={h.id} className="flex items-center gap-2 py-2.5">
                {h.status === 'sent' ? <CheckCheck size={15} className="shrink-0 text-income" /> : <Clock size={15} className="shrink-0 text-muted" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{h.subject}</span>
                  <span className="block text-xs text-muted">
                    {h.channel === 'push' ? 'Aviso al celular' : audienceLabel(h.audience)} · {h.status === 'sent' ? `enviado a ${h.sent ?? 0}` : h.status === 'sending' ? 'enviando…' : 'en cola'}
                  </span>
                </span>
                {h.status === 'pending' && (
                  <button aria-label="Cancelar envío" onClick={() => void deleteDoc(doc(fs, 'outbox', h.id))} className="flex size-8 items-center justify-center rounded-full bg-elevated text-muted">
                    <Trash2 size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
