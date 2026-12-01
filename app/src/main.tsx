import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
// Escucha el aviso de instalación de Android desde el arranque, antes de que se pinte cualquier pantalla
import './lib/install'
import { registerSW } from 'virtual:pwa-register'
import { initDiag } from './lib/diag'
import { initTheme } from './lib/theme'
import { applyTextSize } from './lib/textSize'
import { captureGiftToken } from './lib/gift'

initTheme()
applyTextSize()
initDiag()
// El enlace del correo de agradecimiento trae ?regalo=...: se guarda antes de que el inicio de sesión cambie la dirección
captureGiftToken()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// La app instalada no se recarga sola: se pregunta por versiones nuevas cada 5 minutos y al volver a abrirla.
// Con registerType 'autoUpdate' la versión nueva se activa y la pantalla se recarga sola.
registerSW({
  immediate: true,
  onRegisteredSW(_url, registration) {
    if (!registration) return
    const check = () => void registration.update().catch(() => undefined)
    window.setInterval(check, 5 * 60_000)
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check())
  },
})
