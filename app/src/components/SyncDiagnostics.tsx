import { RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { forcePushToCloud, pullFromCloud, syncInfo, type SyncInfo } from '../lib/cloud'
import { useSession } from '../lib/session'
import { BUILD_ID } from '../lib/update'

const PROVIDERS: Record<string, string> = { 'google.com': 'Google', password: 'Correo y contraseña' }

function agoText(ms: number | null) {
  if (!ms) return 'sin fecha'
  const min = Math.round((Date.now() - ms) / 60_000)
  if (min < 2) return 'hace un momento'
  if (min < 60) return `hace ${min} min`
  if (min < 60 * 24) return `hace ${Math.round(min / 60)} h`
  return `hace ${Math.round(min / 1440)} d`
}

/** Muestra con qué cuenta y versión estás y qué hay en la nube, y deja forzar la sincronización a mano. */
export function SyncDiagnostics() {
  const { user } = useAuth()
  const session = useSession()
  const [info, setInfo] = useState<SyncInfo | null>(null)
  const [ask, setAsk] = useState<'pull' | 'push' | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(() => {
    void syncInfo(session.uid).then(setInfo).catch(() => setInfo(null))
  }, [session.uid])
  useEffect(load, [load])

  const providers = (user?.providerData ?? []).map((p) => PROVIDERS[p.providerId] ?? p.providerId).join(' + ') || '—'
  const row = (k: string, v: string) => (
    <div className="flex justify-between gap-3 py-1.5">
      <dt className="text-muted">{k}</dt>
      <dd className="tabular text-right font-medium">{v}</dd>
    </div>
  )

  const run = async (what: 'pull' | 'push') => {
    setBusy(true)
    setMsg(null)
    try {
      if (what === 'pull') await pullFromCloud(session.uid)
      else await forcePushToCloud(session.uid)
      setMsg({ ok: true, text: what === 'pull' ? 'Listo: este dispositivo quedó igual que la nube.' : 'Listo: la nube quedó igual que este dispositivo.' })
      setAsk(null)
      load()
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : 'No se pudo. Revisa tu conexión.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-2 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-base font-bold">Mis dispositivos</h2>
        <button aria-label="Actualizar datos" onClick={load} className="flex size-11 items-center justify-center rounded-full bg-elevated text-muted">
          <RefreshCw size={14} />
        </button>
      </div>
      <p className="text-xs text-muted">Si en el PC y en el celular ves cosas distintas, compara estos datos en los dos: la cuenta tiene que ser la misma.</p>

      <dl className="divide-y divide-line text-xs">
        {row('Cuenta', session.email)}
        {row('Entraste con', providers)}
        {row('Identificador de cuenta', session.uid.slice(0, 8))}
        {row('Versión de la app', BUILD_ID)}
        {row('Este dispositivo', info ? info.device : '…')}
        {row('Versión de datos aquí', info ? (info.localRev === null ? 'sin sincronizar' : `#${info.localRev}`) : '…')}
        {row('En la nube', info ? (info.cloud ? `#${info.cloud.rev} · de ${info.cloud.device} · ${agoText(info.cloud.updatedAt)}` : 'vacía') : '…')}
        {row('Cambios sin subir', info ? (info.dirty ? 'sí' : 'no') : '…')}
      </dl>

      {msg && (
        <p role="status" className={`text-xs ${msg.ok ? 'text-income' : 'text-expense'}`}>
          {msg.text}
        </p>
      )}

      {ask ? (
        <div className="rounded-2xl border border-warn/40 bg-warn/10 p-3 text-xs">
          <p className="text-warn">
            {ask === 'pull'
              ? 'Este dispositivo se va a reemplazar con lo que hay en la nube. Antes guardamos una copia de lo que tienes aquí.'
              : 'La nube se va a reemplazar con lo que hay en ESTE dispositivo. Lo que hay allá se pierde.'}
          </p>
          <div className="mt-2 flex gap-2">
            <button onClick={() => setAsk(null)} disabled={busy} className="rounded-lg bg-elevated px-3 py-1.5 font-semibold">
              Cancelar
            </button>
            <button onClick={() => void run(ask)} disabled={busy} className="rounded-lg bg-warn px-3 py-1.5 font-bold text-bg disabled:opacity-60">
              {busy ? 'Un momento…' : 'Sí, hazlo'}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <button onClick={() => setAsk('pull')} className="rounded-xl bg-elevated px-3 py-2.5 text-xs font-semibold active:scale-[0.98]">
            Traer lo de la nube
          </button>
          <button onClick={() => setAsk('push')} className="rounded-xl bg-elevated px-3 py-2.5 text-xs font-semibold active:scale-[0.98]">
            Subir lo de este dispositivo
          </button>
        </div>
      )}
    </section>
  )
}
