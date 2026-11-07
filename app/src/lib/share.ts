export const APP_URL = 'https://myfinance-gr23.web.app'
/** La web de información: ahí está el botón de descarga y la explicación para quien aún no conoce la app. */
export const INVITE_URL = 'https://myfinance-info.web.app'

/** Abre el menú de compartir del celular; en computador copia el texto. Devuelve true si se copió. */
export async function shareText(text: string, url: string = APP_URL): Promise<boolean> {
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Myfinance', text, url })
      return false
    }
    await navigator.clipboard.writeText(`${text} ${url}`)
    return true
  } catch {
    return false // canceló
  }
}

/** Mensaje para invitar a un amigo: cuenta lo que llevas sin mostrar montos y lleva a la web de descarga. */
export function inviteMessage(level: number, streak: number) {
  const progress = streak >= 2 ? `Voy en nivel ${level} y con ${streak} días de racha` : `Voy en nivel ${level}`
  return `${progress} en Myfinance, la app donde Tití me ayuda a manejar mi plata. Pruébala, es gratis para los primeros:`
}
