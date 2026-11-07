import { createElement } from 'react'
import { Annoyed, BookOpen, Calculator, CalendarDays, Flag, Flame, Footprints, Frown, Gem, GraduationCap, Laugh, LifeBuoy, Lightbulb, Meh, Medal, NotebookText, PartyPopper, PawPrint, PiggyBank, Rocket, Smile, Sparkles, Star, Swords, Target, ThumbsDown, ThumbsUp, Ticket, Trophy, Utensils, Film, CircleHelp, type LucideIcon } from 'lucide-react'

/**
 * Los logros guardan un "emoji" como clave corta (también viaja en el historial verificable); aquí se dibuja como
 * un ícono SVG, que se ve igual en todos los celulares y toma el color del texto.
 */
const ICONS: Record<string, LucideIcon> = {
  '🔥': Flame,
  '🌟': Star,
  '👣': Footprints,
  '🗓️': CalendarDays,
  '🏆': Trophy,
  '🏁': Flag,
  '🐷': PiggyBank,
  '🛟': LifeBuoy,
  '📚': BookOpen,
  '🎓': GraduationCap,
  '🧮': Calculator,
  '📒': NotebookText,
  '🎯': Target,
  '💎': Gem,
  '🎞️': Film,
  '🎟️': Ticket,
  '🍽️': Utensils,
  '💡': Lightbulb,
  '✨': Sparkles,
  '🎉': PartyPopper,
  '🚀': Rocket,
  '👍': ThumbsUp,
  '👎': ThumbsDown,
  '🦊': PawPrint,
  '🥇': Medal,
  '🥈': Medal,
  '🥉': Medal,
  '😕': Annoyed,
  '🙁': Frown,
  '😐': Meh,
  '🙂': Smile,
  '🤩': Laugh,
  '⚔️': Swords,
}

export const glyphFor = (key: string): LucideIcon => ICONS[key] ?? CircleHelp

/** Ícono SVG para una clave de logro o estado (ver ICONS). */
export function Glyph({ k, size = 20, className }: { k: string; size?: number; className?: string }) {
  return createElement(glyphFor(k), { size, strokeWidth: 1.9, className, 'aria-hidden': true })
}
