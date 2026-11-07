import { useSyncExternalStore } from 'react'

/** Vibración y sonidos suaves. Todo es opcional y se apaga en Ajustes. */
interface Feel {
  haptics: boolean
  sounds: boolean
}

const KEY = 'myfinance:feel'

function read(): Feel {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Feel>
    return { haptics: p.haptics !== false, sounds: p.sounds === true }
  } catch {
    return { haptics: true, sounds: false }
  }
}

let state = read()
const listeners = new Set<() => void>()

export function setFeel(patch: Partial<Feel>) {
  state = { ...state, ...patch }
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* sin almacenamiento */
  }
  listeners.forEach((l) => l())
}

export const useFeel = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => {
        listeners.delete(l)
      }
    },
    () => state,
  )

/* ───────────── Vibración ───────────── */

const PATTERNS = { tick: 8, ok: [14, 40, 14], win: [20, 50, 20, 50, 60] } as const

function buzz(kind: keyof typeof PATTERNS) {
  if (!state.haptics) return
  try {
    navigator.vibrate?.(PATTERNS[kind] as number | number[])
  } catch {
    /* el aparato no vibra */
  }
}

/* ───────────── Sonidos (sintetizados, sin archivos) ───────────── */

let ctx: AudioContext | null = null

function note(freq: number, start: number, dur: number, type: OscillatorType = 'triangle', vol = 0.12) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + start)
  gain.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur)
  osc.connect(gain).connect(ctx.destination)
  osc.start(ctx.currentTime + start)
  osc.stop(ctx.currentTime + start + dur + 0.05)
}

function sound(kind: 'coin' | 'win' | 'pop') {
  if (!state.sounds) return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    if (kind === 'coin') {
      note(988, 0, 0.09)
      note(1319, 0.08, 0.2)
    } else if (kind === 'win') {
      ;[523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.28))
    } else note(660, 0, 0.1, 'sine', 0.08)
  } catch {
    /* sin audio */
  }
}

/** Sensaciones listas para usar en la app. */
export const feel = {
  /** Un toque suave (llegó una moneda) */
  tick: () => buzz('tick'),
  /** Se guardó algo */
  coin: () => {
    buzz('ok')
    sound('coin')
  },
  /** Nivel o insignia nueva */
  win: () => {
    buzz('win')
    sound('win')
  },
  /** Botón especial */
  pop: () => {
    buzz('tick')
    sound('pop')
  },
}
