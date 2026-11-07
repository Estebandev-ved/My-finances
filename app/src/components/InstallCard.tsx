import { Download, Share, X } from 'lucide-react'
import { useState } from 'react'
import { useInstall } from '../lib/install'

/**
 * Invita a instalar Myfinance como app. En Android abre el cuadro nativo de instalación;
 * en iPhone explica el paso a paso. Con `always` ignora el "Ahora no" (se usa en Ajustes).
 */
export function InstallCard({ always = false }: { always?: boolean }) {
  const { state, install, dismiss, dismissedRecently } = useInstall()
  const [hiddenNow, setHiddenNow] = useState(false)
  const [busy, setBusy] = useState(false)

  if (state === 'hidden' || hiddenNow || (!always && dismissedRecently)) return null

  return (
    <section aria-label="Instalar Myfinance" className="rise relative flex items-center gap-3 rounded-3xl border border-brand/40 bg-brand/10 p-3.5 pr-10">
      <img src="/pwa-192.png" alt="" width={52} height={52} className="size-[52px] shrink-0 rounded-2xl" />
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-sm font-bold leading-tight">Ten Myfinance en tu celular</h2>
        {state === 'android' ? (
          <p className="text-xs text-muted">Se abre como una app, sin navegador, y entras de un toque.</p>
        ) : (
          <p className="text-xs text-muted">
            En Safari toca <Share size={12} className="inline -translate-y-px" aria-label="Compartir" /> y luego «Agregar a pantalla de inicio».
          </p>
        )}
        {state === 'android' && (
          <button
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                if (await install()) setHiddenNow(true)
              } finally {
                setBusy(false)
              }
            }}
            className="mt-2 flex items-center gap-1.5 rounded-full bg-brand px-4 py-1.5 text-xs font-bold text-white active:scale-95 disabled:opacity-60"
          >
            <Download size={13} /> Instalar app
          </button>
        )}
      </div>
      {!always && (
        <button
          aria-label="Ahora no"
          onClick={() => {
            dismiss()
            setHiddenNow(true)
          }}
          className="absolute right-2 top-2 flex size-8 items-center justify-center rounded-full text-muted"
        >
          <X size={16} />
        </button>
      )}
    </section>
  )
}
