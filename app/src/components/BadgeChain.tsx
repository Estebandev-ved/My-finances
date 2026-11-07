import { Check, Copy, Link2, Send } from 'lucide-react'
import { useState } from 'react'
import { badgeRequestText, earnedChainBadges, isWalletAddress } from '../lib/badges'
import type { GameState } from '../lib/game'
import { Glyph } from './Glyph'

const KEY = 'myfinance:badge-address'

const loadAddress = () => {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

/** Tarjeta opcional: insignias que se pueden guardar en cadena (no transferibles). Sin backend: arma un texto para mandarle al equipo. */
export function BadgeChain({ game }: { game: Pick<GameState, 'badges'> }) {
  const [address, setAddress] = useState(loadAddress)
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const earned = earnedChainBadges(game)
  const valid = isWalletAddress(address)

  const save = (v: string) => {
    setAddress(v)
    setText('')
    try {
      localStorage.setItem(KEY, v.trim())
    } catch {
      /* sin almacenamiento */
    }
  }

  const request = async () => {
    const t = badgeRequestText(address, earned)
    setText(t)
    if (navigator.share) {
      try {
        await navigator.share({ text: t })
        return
      } catch {
        /* canceló: dejamos el texto a la vista */
      }
    }
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* el texto queda a la vista para copiarlo a mano */
    }
  }

  return (
    <section className="rise t-ink space-y-3 p-4">
      <div className="flex items-center gap-2">
        <Link2 size={18} className="shrink-0 text-brand-soft" />
        <h2 className="font-display text-base font-bold">Tus insignias en cadena</h2>
      </div>
      <p className="text-xs text-muted">Es opcional. Son recuerdos digitales de tus logros: no son plata, no se pueden vender ni pasar a otra persona. El equipo te las emite a mano, gratis.</p>

      {earned.length === 0 ? (
        <p className="text-sm text-muted">Aún no ganas ninguna de las que se pueden guardar. Sigue anotando y ganando logros.</p>
      ) : (
        <ul className="space-y-1.5">
          {earned.map((b) => (
            <li key={b.id} className="t-bar t-bar-income flex items-center gap-3 p-2.5">
              <span className="text-2xl" aria-hidden>
                <Glyph k={b.emoji} size={24} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight">{b.name}</span>
                <span className="block text-xs text-muted">{b.description}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {earned.length > 0 && (
        <div className="space-y-2">
          <label htmlFor="badge-address" className="block text-xs font-semibold">
            Tu dirección pública de wallet
          </label>
          <input
            id="badge-address"
            value={address}
            onChange={(e) => save(e.target.value)}
            placeholder="0x…"
            inputMode="text"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-mono text-xs"
          />
          <p className="text-xs text-muted">
            Solo la dirección pública, la que empieza por 0x. <b>Nunca</b> pegues aquí una frase de recuperación ni una llave privada.
          </p>
          {address && !valid && <p className="text-xs font-semibold text-expense">Esa dirección no parece válida: debe tener 0x y 40 caracteres.</p>}

          <button onClick={request} disabled={!valid} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand px-4 py-2.5 text-sm font-bold text-white active:scale-95 disabled:opacity-40">
            <Send size={16} /> Pedir mi insignia
          </button>
        </div>
      )}

      {text && (
        <div className="t-bar t-bar-tip space-y-2 p-3">
          <p className="text-xs text-muted">Mándale este mensaje al equipo (por WhatsApp o como te hayan escrito):</p>
          <pre className="whitespace-pre-wrap break-words font-sans text-xs">{text}</pre>
          <button onClick={copy} className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold active:scale-95">
            {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copiado' : 'Copiar texto'}
          </button>
        </div>
      )}
    </section>
  )
}
