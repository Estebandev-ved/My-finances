/**
 * Bloqueo de la app, por dispositivo (no se sincroniza).
 * El PIN nunca se guarda: solo un hash PBKDF2 con sal. La biometría usa WebAuthn del propio teléfono
 * (Face ID / Touch ID / huella) como llave local: Myfinance nunca ve tu cara ni tu huella.
 */
export type LockMode = 'none' | 'pin' | 'bio'

export interface LockConfig {
  mode: LockMode
  salt?: string
  hash?: string
  credId?: string
  /** Cuánto tiempo fuera de la app antes de pedir el desbloqueo (0 = siempre) */
  timeoutMs: number
}

const KEY = 'myfinance:lock'
export const LOCK_EVENT = 'myfinance:lock-changed'

export const TIMEOUTS: { ms: number; label: string }[] = [
  { ms: 0, label: 'Siempre' },
  { ms: 60_000, label: '1 min' },
  { ms: 5 * 60_000, label: '5 min' },
  { ms: 15 * 60_000, label: '15 min' },
]

export function readLock(): LockConfig {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const c = JSON.parse(raw) as LockConfig
      return { ...c, timeoutMs: c.timeoutMs ?? 60_000 }
    }
  } catch {
    /* sin almacenamiento */
  }
  return { mode: 'none', timeoutMs: 60_000 }
}

export function writeLock(c: LockConfig) {
  try {
    if (c.mode === 'none') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify(c))
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(LOCK_EVENT))
}

export const clearLock = () => writeLock({ mode: 'none', timeoutMs: 60_000 })

const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function derive(pin: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 150_000, hash: 'SHA-256' }, key, 256)
  return b64(bits)
}

/** Guarda un PIN nuevo (conservando el tiempo y, si ya había, la biometría). */
export async function savePin(pin: string, mode: 'pin' | 'bio', patch: Partial<LockConfig> = {}) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const prev = readLock()
  writeLock({ ...prev, ...patch, mode, salt: b64(salt), hash: await derive(pin, salt) })
}

export async function verifyPin(pin: string): Promise<boolean> {
  const { salt, hash } = readLock()
  if (!salt || !hash) return false
  return (await derive(pin, unb64(salt))) === hash
}

export async function biometricAvailable(): Promise<boolean> {
  try {
    return !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())
  } catch {
    return false
  }
}

const challenge = () => crypto.getRandomValues(new Uint8Array(32))

/** Registra Face ID / Touch ID / huella como llave de este teléfono. Devuelve el id de la credencial. */
export async function registerBiometric(userName: string): Promise<string> {
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: challenge(),
      rp: { name: 'Myfinance', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: userName, displayName: userName },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null
  if (!cred) throw new Error('cancelado')
  return b64(cred.rawId)
}

export async function verifyBiometric(credId: string): Promise<boolean> {
  try {
    const res = await navigator.credentials.get({
      publicKey: { challenge: challenge(), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: unb64(credId) as BufferSource }], userVerification: 'required', timeout: 60_000 },
    })
    return !!res
  } catch {
    return false
  }
}
