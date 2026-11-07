import type { CoachReport } from './coach'
import type { GameState } from './game'

/**
 * Lo que dice Tití en el inicio según cómo va la persona. Devuelve null si no hay nada especial que decir
 * (entonces el inicio usa su mensaje de siempre). La primera regla que aplica gana.
 */
export function rufoSays(game: GameState | undefined, coach: CoachReport | undefined, hour: number): string | null {
  if (!game) return null
  if (game.streakAtRisk) return `¡Ojo! Tu racha de ${game.streak} días se apaga hoy. Anota algo pequeño y la salvas.`
  if (coach?.enough && coach.balanceProjected !== null && coach.balanceProjected < 0) return 'Ojo con el ritmo del ciclo, pero vamos a tiempo. Mira el Coach y ajustamos juntos.'
  if (coach?.enough && coach.savingsRate !== null && coach.savingsRate >= 20) return `¡Qué nivel! Vas ahorrando ${coach.savingsRate}% este mes. Así se hace, socio.`
  if (game.streak >= 7) return `${game.streak} días seguidos anotando. ¡Eres una máquina!`
  if (game.streak >= 3 && game.loggedToday) return `${game.streak} días de racha y hoy ya anotaste. Mañana vamos por el ${game.streak + 1}.`
  if (!game.loggedToday && hour >= 12 && hour < 15) return '¿Ya anotaste el almuerzo? Toma 10 segundos.'
  if (!game.loggedToday && hour >= 18) return 'Antes de dormir: cierra tu día anotando lo que gastaste. Mañana ya no te acuerdas.'
  if (game.activeDays === 0) return '¡Quiubo! Para empezar, anota tu primer movimiento con el botón rojo.'
  return null
}
