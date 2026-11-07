import { Star } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { nowMs } from '../lib/clock'
import { getMyReview, markReviewDone, reviewDue, reviewHidden, snoozeReview } from '../lib/review'
import { useSession } from '../lib/session'

/** Invita a opinar una sola vez a quien ya lleva unos días. "Luego" la esconde una semana. */
export function ReviewCard({ firstTxAt, activeDays }: { firstTxAt: number | null; activeDays: number }) {
  const { uid } = useSession()
  const [hidden, setHidden] = useState(reviewHidden)
  const due = reviewDue(firstTxAt, activeDays, nowMs())

  // Si en la nube ya hay una reseña (otro celular, reinstalación), no se insiste
  useEffect(() => {
    if (!due || hidden) return
    getMyReview(uid)
      .then((r) => {
        if (r) {
          markReviewDone()
          setHidden(true)
        }
      })
      .catch(() => undefined)
  }, [due, hidden, uid])

  if (!due || hidden) return null
  return (
    <section className="rise t-bar flex items-center gap-3 p-3.5">
      <Star size={22} className="shrink-0 text-brand-soft" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold leading-tight">¿Cómo te ha parecido Myfinance?</span>
        <span className="block text-xs text-muted">Cuéntanos en un minuto. Si quieres, tu opinión aparece en nuestra web.</span>
      </span>
      <Link to="/mas/resena" className="shrink-0 rounded-full bg-brand px-3.5 py-2 text-xs font-bold text-white active:scale-95">
        Opinar
      </Link>
      <button
        aria-label="Ahora no"
        onClick={() => {
          snoozeReview()
          setHidden(true)
        }}
        className="shrink-0 text-xs text-muted"
      >
        Luego
      </button>
    </section>
  )
}
