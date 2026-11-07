import { Gift, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { shortAddress } from '../lib/chain'
import { cancelPreorder, COIN_GIFT, createPreorder, usePreorder } from '../lib/coinPreorder'
import { useFounder } from '../lib/founder'
import { checkSolanaAddress, COIN_URL, WALLET_URL } from '../lib/solana'

/** Regalo para fundadores: desbloquear las monedas de regalo dejando la dirección pública de la billetera. */
export function CoinPreorderCard({ compact = false }: { compact?: boolean }) {
  const { user, isAdmin } = useAuth()
  // El admin entra directo (sin documento de miembro): también puede probar la preorden
  const founder = useFounder() || isAdmin
  const preorder = usePreorder(founder ? user?.uid : undefined)
  const [input, setInput] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (!founder || !user || preorder === undefined) return null

  // En el inicio solo un aviso que lleva a Mi cripto, y desaparece cuando ya hizo la preorden
  if (compact) {
    if (preorder) return null
    return (
      <Link to="/mas/cripto" className="rise t-bar t-bar-tip flex items-center gap-3 p-3.5 active:scale-[0.99]">
        <Gift size={20} className="shrink-0 text-brand-soft" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Tienes {COIN_GIFT} monedas de regalo</span>
          <span className="block text-xs text-muted">Por ser fundador. Desbloquéalas gratis →</span>
        </span>
      </Link>
    )
  }

  const open = input !== null
  const value = input ?? ''

  const submit = async () => {
    setError('')
    const c = checkSolanaAddress(value)
    if (!c.ok) return setError(c.reason)
    setBusy(true)
    try {
      await createPreorder(user.uid, user.displayName ?? user.email ?? 'Fundador', c.address)
      setInput(null)
    } catch {
      setError('No pude guardar tu preorden. Revisa tu conexión e inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="rise t-ink space-y-3 p-4">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold">
        <Gift size={18} className="text-brand-soft" /> Regalo para fundadores
      </h2>

      {preorder ? (
        <>
          <p className="text-sm text-ink/85">
            {preorder.status === 'sent' ? (
              <>
                ¡Listo! Te enviamos tus <b>{preorder.amount} monedas</b> a <span className="font-mono">{shortAddress(preorder.address)}</span>.
              </>
            ) : (
              <>
                Tu preorden está lista: te enviaremos tus <b>{preorder.amount} monedas</b> a <span className="font-mono">{shortAddress(preorder.address)}</span>. Te avisamos cuando salgan.
              </>
            )}
          </p>
          {preorder.status === 'pending' && (
            <button
              onClick={() => {
                if (confirm('¿Cancelar tu preorden? Puedes volver a hacerla cuando quieras.')) void cancelPreorder(user.uid)
              }}
              className="text-xs text-muted underline"
            >
              Cancelar preorden
            </button>
          )}
        </>
      ) : !open ? (
        <>
          <p className="text-sm text-ink/85">
            Por ser fundador te regalamos <b>{COIN_GIFT} monedas</b>. Es <b>gratis</b>: solo desbloquéalas con la preorden y dinos a qué billetera mandarlas.
          </p>
          <button onClick={() => setInput('')} className="t-ink w-full py-3 font-display font-bold">
            Desbloquear mis {COIN_GIFT} monedas · gratis
          </button>
          <p className="text-xs text-muted">
            La moneda está en la red <b>Solana</b> (<a href={COIN_URL} target="_blank" rel="noopener noreferrer" className="underline">verla en pump.fun</a>). Es una moneda de comunidad: su precio sube y baja, puede valer cero y no es una inversión.
          </p>
        </>
      ) : (
        <>
          <p className="text-sm text-ink/85">Pega la dirección <b>pública</b> de tu billetera de <b>Solana</b> (la de Phantom, por ejemplo). Ahí te las enviamos.</p>
          <input value={value} onChange={(e) => setInput(e.target.value)} placeholder="Dirección de Solana" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Dirección de tu billetera" className="w-full rounded-md border border-line bg-elevated px-3 py-3 font-mono text-sm outline-none focus:border-brand" />
          <p className="flex gap-2 text-xs text-muted">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-income" />
            Revisa bien la dirección: si está mal, las monedas se pierden. Nunca pegues tu frase semilla ni tus llaves privadas.
          </p>
          {error && <p className="t-bar t-bar-expense p-3 text-sm">{error}</p>}
          <div className="t-bar t-bar-tip space-y-1 p-3 text-xs leading-snug">
            <b className="block text-sm">¿Aún no tienes billetera?</b>
            Crea una gratis con Phantom (en el celular o como extensión) y copia la dirección que te muestra.{' '}
            <a href={WALLET_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
              Descargar Phantom
            </a>
            . Descárgala solo desde su sitio oficial y guarda tu frase secreta donde nadie la vea. Dentro de Phantom también puedes comprar cripto con tarjeta o transferencia.
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setInput(null); setError('') }} className="rounded-md border border-line px-4 py-3 text-sm text-muted">
              Ahora no
            </button>
            <button onClick={submit} disabled={busy || !value.trim()} className="t-ink flex-1 py-3 font-display font-bold disabled:opacity-40">
              {busy ? 'Guardando…' : 'Hacer mi preorden'}
            </button>
          </div>
        </>
      )}
    </section>
  )
}
