import { Copy, Download, ShieldCheck, ShieldAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { checkSeals, readSeals, sealPastDays, type SealCheck } from '../lib/anchor'
import { buildCertificate, certificateText, explainBreak, reconcileLedger, verifyLedger, type Certificate, type ChainReport } from '../lib/ledger'
import { useSession } from '../lib/session'

type Phase = 'idle' | 'working' | 'done'

/**
 * "Verificar mi historial": recorre el libro de huellas de tus movimientos, dice si está íntegro o dónde se rompe,
 * y deja bajar un certificado. Nada de plata sale del teléfono: solo huellas y, de cada día, una raíz sellada.
 */
export function LedgerCard() {
  const session = useSession()
  const [phase, setPhase] = useState<Phase>('idle')
  const [progress, setProgress] = useState('')
  const [report, setReport] = useState<ChainReport | null>(null)
  const [seals, setSeals] = useState<SealCheck | null>(null)
  const [cert, setCert] = useState<Certificate | null>(null)
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)

  // Al abrir: poner al día el libro y sellar los días terminados, sin molestar
  useEffect(() => {
    void sealPastDays(session.uid).catch(() => undefined)
  }, [session.uid])

  const run = async () => {
    setPhase('working')
    setNote('')
    setSeals(null)
    setCopied(false)
    try {
      setProgress('Anotando los cambios que faltaban…')
      await reconcileLedger((done, total) => setProgress(`Anotando… ${done} de ${total}`))
      setProgress('Revisando eslabón por eslabón…')
      const r = await verifyLedger((done) => setProgress(`Revisando… ${done} entradas`))
      setReport(r)

      let check: SealCheck | null = null
      try {
        await sealPastDays(session.uid)
        check = await checkSeals(session.uid)
        setSeals(check)
      } catch {
        setNote('No pude consultar los sellos de la nube (¿sin internet?). La revisión de arriba sí es completa.')
      }
      const mine = readSeals(session.uid)
      setCert(await buildCertificate(r, mine.map((s) => ({ day: s.day, root: s.root, n: s.n }))))
      setPhase('done')
    } catch {
      setNote('No se pudo revisar. Intenta de nuevo.')
      setPhase('idle')
    }
  }

  const download = () => {
    if (!cert) return
    const blob = new Blob([JSON.stringify(cert, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `myfinance-certificado-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const copy = async () => {
    if (!cert) return
    try {
      await navigator.clipboard.writeText(certificateText(cert))
      setCopied(true)
    } catch {
      setNote('No se pudo copiar. Descarga el archivo.')
    }
  }

  const ok = report?.ok === true

  return (
    <section className="rise t-ink space-y-3 p-4">
      <div className="flex items-start gap-3">
        {phase === 'done' && !ok ? <ShieldAlert size={22} className="mt-0.5 shrink-0 text-expense" /> : <ShieldCheck size={22} className="mt-0.5 shrink-0 text-brand-soft" />}
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-bold leading-tight">Verificar mi historial</h2>
          <p className="mt-0.5 text-xs text-muted">
            Cada movimiento que anotas deja una huella encadenada con la anterior. Si alguien cambiara algo ya anotado, la cadena se rompería. Tu plata y tus notas nunca salen del teléfono: solo sale una huella de cada día, con la hora de Google.
          </p>
        </div>
      </div>

      {phase === 'working' && (
        <p role="status" className="text-xs text-muted">
          {progress}
        </p>
      )}

      {phase === 'done' && report && (
        <div className={`t-bar ${ok ? 't-bar-income' : 't-bar-expense'} space-y-1.5 p-3 text-sm`} role="status">
          {ok ? (
            <>
              <p className="font-semibold">Tu historial está íntegro.</p>
              <p className="text-xs text-muted">
                {report.total} anotaciones, todas encadenadas y sin tocar. Editar o borrar un movimiento está permitido: queda como una corrección nueva, sin borrar lo anterior.
                {report.genesis > 0 && ` ${report.genesis} ya existían cuando se activó este libro.`}
                {report.observed > 0 && ` ${report.observed} llegaron por sincronización o respaldo.`}
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Hay un punto donde el historial no cuadra.</p>
              <p className="text-xs text-muted">{report.brokenAt ? explainBreak(report.brokenAt) : ''}</p>
              <p className="text-xs text-muted">Lo anterior a esa entrada sigue bien. Puede pasar si se manipuló el almacenamiento del teléfono.</p>
            </>
          )}
          {seals &&
            (seals.checked === 0 ? (
              <p className="text-xs text-muted">Aún no hay días sellados en la nube; se sellan al terminar cada día.</p>
            ) : seals.mismatched.length === 0 ? (
              <p className="text-xs text-muted">{seals.matching} días sellados en la nube coinciden con tu historial.</p>
            ) : (
              <p className="text-xs text-warn">
                {seals.mismatched.length} de {seals.checked} días sellados no coinciden con lo que tienes ahora ({seals.mismatched.slice(0, 3).join(', ')}
                {seals.mismatched.length > 3 ? '…' : ''}). Puede pasar si cambiaste de teléfono o se reinició el libro; si no, revisa.
              </p>
            ))}
        </div>
      )}

      {note && <p className="text-xs text-warn">{note}</p>}

      <div className="flex flex-wrap gap-2">
        <button onClick={() => void run()} disabled={phase === 'working'} className="rounded-full bg-brand px-4 py-2 text-xs font-bold text-white active:scale-95 disabled:bg-elevated disabled:text-muted">
          {phase === 'working' ? 'Revisando…' : phase === 'done' ? 'Revisar otra vez' : 'Verificar ahora'}
        </button>
        {phase === 'done' && cert && (
          <>
            <button onClick={download} className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold active:scale-95">
              <Download size={14} /> Certificado
            </button>
            <button onClick={() => void copy()} className="flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs font-semibold active:scale-95">
              <Copy size={14} /> {copied ? 'Copiado' : 'Copiar texto'}
            </button>
          </>
        )}
      </div>
      <p className="text-xs text-muted">El certificado no lleva montos ni notas. Prueba que lo anotado no se reescribió; no que los datos sean ciertos.</p>
    </section>
  )
}
