import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useCallback, useEffect, useState } from 'react'
import { deviceId } from './cloud'
import { fs } from './firebase'

/** Clave pública VAPID (es pública por diseño). La privada vive solo en el servicio de envío. */
const VAPID_PUBLIC = 'BKSYQNqfALcnOlyS3l8abnVdg8o0B6tcy4QwFlKM6R2s604I3JRAJ0NFhCC8WZYx4ERqNUEIfM75D025QfLTd-Q'

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const toKey = (b64: string) => {
  const raw = atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

const subRef = () => doc(fs, 'pushSubs', deviceId())

async function currentSubscription() {
  const reg = await navigator.serviceWorker.ready
  return { reg, sub: await reg.pushManager.getSubscription() }
}

async function save(uid: string, sub: PushSubscription) {
  await setDoc(subRef(), { uid, sub: JSON.stringify(sub), updatedAt: serverTimestamp() })
}

/** Pide permiso, suscribe este dispositivo y guarda su dirección de envío. Debe llamarse desde un toque del usuario. */
export async function enablePush(uid: string): Promise<'ok' | 'denied' | 'unsupported'> {
  if (!pushSupported()) return 'unsupported'
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const { reg, sub } = await currentSubscription()
  const subscription = sub ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(VAPID_PUBLIC) as BufferSource }))
  await save(uid, subscription)
  return 'ok'
}

export async function disablePush() {
  if (!pushSupported()) return
  const { sub } = await currentSubscription()
  await sub?.unsubscribe().catch(() => undefined)
  await deleteDoc(subRef()).catch(() => undefined)
}

/** Si ya había permiso, vuelve a guardar la dirección de envío (el navegador a veces la cambia). */
export async function refreshPush(uid: string) {
  if (!pushSupported() || Notification.permission !== 'granted') return
  try {
    const { sub } = await currentSubscription()
    if (sub) await save(uid, sub)
  } catch {
    /* se reintenta en la próxima apertura */
  }
}

export type PushState = 'unsupported' | 'denied' | 'off' | 'on'

export function usePush(uid: string) {
  const [state, setState] = useState<PushState>(() => (!pushSupported() ? 'unsupported' : Notification.permission === 'denied' ? 'denied' : 'off'))

  useEffect(() => {
    if (!pushSupported() || Notification.permission !== 'granted') return
    let cancelled = false
    void currentSubscription().then(({ sub }) => !cancelled && setState(sub ? 'on' : 'off'))
    return () => {
      cancelled = true
    }
  }, [])

  const turnOn = useCallback(async () => {
    const r = await enablePush(uid)
    setState(r === 'ok' ? 'on' : r === 'denied' ? 'denied' : 'unsupported')
    return r
  }, [uid])
  const turnOff = useCallback(async () => {
    await disablePush()
    setState('off')
  }, [])

  return { state, turnOn, turnOff }
}
