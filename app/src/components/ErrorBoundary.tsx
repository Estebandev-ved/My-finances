import { Component, useState, type ErrorInfo, type ReactNode } from 'react'
import { pushError } from '../lib/diag'
import { Character } from './Character'
import { ReportSheet } from './ReportSheet'

/** Si una pantalla se rompe, en vez de dejar la app en blanco se muestra esto, con envío del reporte en un toque. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    pushError(`Pantalla rota: ${error.message} ${(info.componentStack ?? '').split('\n')[1]?.trim() ?? ''}`)
  }

  render() {
    if (this.state.error) return <CrashScreen message={this.state.error.message} onRetry={() => this.setState({ error: null })} />
    return this.props.children
  }
}

function CrashScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  const [reporting, setReporting] = useState(false)
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-bg px-8 text-center">
      <Character name="rufo" mood="surprised" className="w-28 rounded-3xl opacity-90" />
      <h1 className="font-display text-xl font-bold">Ups, algo se rompió</h1>
      <p className="max-w-xs text-sm text-muted">No fue tu culpa. Tus datos están a salvo. Cuéntanos y lo arreglamos.</p>
      <p className="max-w-xs truncate text-xs text-muted/70">{message}</p>
      <button onClick={() => setReporting(true)} className="mt-2 w-full max-w-xs rounded-2xl bg-brand py-3 font-display font-bold text-white active:scale-[0.98]">
        Enviar reporte
      </button>
      <button onClick={onRetry} className="w-full max-w-xs rounded-2xl bg-elevated py-3 text-sm font-semibold">
        Intentar de nuevo
      </button>
      <button onClick={() => window.location.assign('/')} className="text-xs text-muted underline-offset-2 hover:underline">
        Volver al inicio
      </button>
      {reporting && <ReportSheet onClose={() => setReporting(false)} initialKind="bug" initialText="La app se rompió y me mostró la pantalla de error." />}
    </div>
  )
}
