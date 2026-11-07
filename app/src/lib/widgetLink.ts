import { deleteDoc, doc, setDoc } from 'firebase/firestore'
import { bogotaIso } from './clock'
import { fs } from './firebase'

const CODE_KEY = 'myfinance:widget-code'
const SENT_KEY = 'myfinance:widget-sent'
/** Paquete de la app de Android (ver android/twa-manifest.json). */
const APK_PACKAGE = 'app.myfinance.twa'

/** Lo único que ve el widget: racha, si hoy anotó y el día. Nunca montos ni movimientos. */
export type WidgetPayload = { streak: number; loggedToday: boolean; day: string }

export const widgetPayload = (game: { streak: number; loggedToday: boolean }, now: number): WidgetPayload => ({
  streak: Math.max(0, Math.min(9999, Math.floor(game.streak))),
  loggedToday: game.loggedToday,
  day: bogotaIso(now),
})

/** Código secreto del widget (32 hex): quien lo tiene puede leer la racha, y nada más. Se crea al vincular. */
export function widgetCode(create = false): string | null {
  try {
    const saved = localStorage.getItem(CODE_KEY)
    if (saved && /^[a-f0-9]{32}$/.test(saved)) return saved
    if (!create) return null
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    const code = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
    localStorage.setItem(CODE_KEY, code)
    return code
  } catch {
    return null
  }
}

export type WidgetSize = 'big' | 'small'

/** Enlace que abre la app de Android y le entrega el código (Chrome lo entiende como `intent:`). Con `pin`, Android le pregunta a la persona si quiere agregar ese widget a su pantalla de inicio (lo pone solo al confirmar). */
export const widgetLinkUrl = (code: string, pin?: WidgetSize) =>
  `intent://link?code=${code}${pin ? `&pin=${pin}` : ''}#Intent;scheme=myfinance;package=${APK_PACKAGE};end`

const ASKED_KEY = 'myfinance:widget-asked'

/** ¿Ya se le preguntó (o dijo "ahora no")? Así la invitación del Inicio no insiste. */
export function widgetAsked(): boolean {
  try {
    return localStorage.getItem(ASKED_KEY) === '1'
  } catch {
    return false
  }
}

export function markWidgetAsked() {
  try {
    localStorage.setItem(ASKED_KEY, '1')
  } catch {
    /* no pasa nada */
  }
}

/** Sube el estado al documento del widget, solo si cambió desde la última vez. */
export async function syncWidget(uid: string, payload: WidgetPayload, force = false): Promise<void> {
  const code = widgetCode()
  if (!code) return
  const stamp = JSON.stringify(payload)
  try {
    if (!force && localStorage.getItem(SENT_KEY) === stamp) return
  } catch {
    /* sin almacenamiento: se envía igual */
  }
  await setDoc(doc(fs, 'widgetState', code), { uid, ...payload, at: Date.now() })
  try {
    localStorage.setItem(SENT_KEY, stamp)
  } catch {
    /* no pasa nada */
  }
}

/** Desvincula: borra el documento y el código de este dispositivo. */
export async function unlinkWidget(): Promise<void> {
  const code = widgetCode()
  try {
    localStorage.removeItem(CODE_KEY)
    localStorage.removeItem(SENT_KEY)
    localStorage.removeItem(ASKED_KEY)
  } catch {
    /* no pasa nada */
  }
  if (code) await deleteDoc(doc(fs, 'widgetState', code))
}
