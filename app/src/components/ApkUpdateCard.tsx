import { Download } from 'lucide-react'
import { useNewerApk } from '../lib/apkUpdate'

/** Solo para quien usa la app de Android (APK): avisa cuando hay un instalador más nuevo en la página de descarga. */
export function ApkUpdateCard() {
  const newer = useNewerApk()
  if (!newer) return null
  return (
    <div role="status" className="rise t-bar t-bar-tip flex items-start gap-3 p-3.5">
      <Download size={22} className="mt-0.5 shrink-0 text-brand-soft" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight">Hay una versión nueva de la app de Android ({newer.latest})</p>
        <p className="text-[12px] text-muted">Descárgala e instálala encima de la actual: tus datos se quedan. Trae mejoras que no llegan solas.</p>
        <div className="mt-2 flex items-center gap-4 text-xs font-semibold">
          <a href="https://myfinance-info.web.app/#descargar" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-brand-soft">
            Descargar
          </a>
          <button onClick={newer.dismiss} className="min-h-11 text-muted">
            Ahora no
          </button>
        </div>
      </div>
    </div>
  )
}
