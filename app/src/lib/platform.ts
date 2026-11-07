/** Paquete de la app de Android (ver android/twa-manifest.json). */
const APK_ORIGIN = 'android-app://app.myfinance.twa'
const KEY = 'myfinance:via-apk'

/**
 * ¿La persona entra desde la app de Android (APK)? Al abrir la app, Android avisa de dónde viene con `document.referrer`;
 * lo recordamos en este dispositivo porque el aviso solo llega al abrirla. No identifica a nadie: solo cuenta cuántas
 * personas usan el APK frente a la web.
 */
export function viaApk(referrer = typeof document === 'undefined' ? '' : document.referrer): boolean {
  try {
    if (referrer.startsWith(APK_ORIGIN)) localStorage.setItem(KEY, '1')
    return localStorage.getItem(KEY) === '1'
  } catch {
    return referrer.startsWith(APK_ORIGIN)
  }
}

// El referrer solo existe al cargar la página: se anota de una vez
viaApk()
