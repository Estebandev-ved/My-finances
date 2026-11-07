import type { GameState } from './game'

/**
 * Catálogo de insignias que el equipo puede emitir on-chain (no transferibles).
 * `id` y `type` deben coincidir con contracts/badge-types.json.
 * `source` es el id de la insignia local de game.ts que la desbloquea: no se inventa nada nuevo,
 * todo sale de logros reales que la persona ya ganó en la app.
 */
export interface ChainBadge {
  id: string
  /** Número de tipo en el contrato */
  type: number
  name: string
  emoji: string
  description: string
  /** Condición, en palabras de la gente */
  condition: string
  /** id de la insignia de game.ts / founder.ts */
  source: string
}

export const CHAIN_BADGES: ChainBadge[] = [
  { id: 'founder', type: 1, name: 'Fundador/a', emoji: '🌟', description: 'Estuviste desde el piloto, cuando Myfinance apenas arrancaba.', condition: 'Entrar al piloto antes de 2027', source: 'founder' },
  { id: 'primer-paso', type: 2, name: 'Primer paso', emoji: '👣', description: 'Anotaste tu primer movimiento. Lo más difícil ya pasó.', condition: 'Anotar tu primer movimiento', source: 'first' },
  { id: 'semana-completa', type: 3, name: 'Semana completa', emoji: '🗓️', description: 'Siete días seguidos anotando. Ya es costumbre.', condition: '7 días seguidos anotando', source: 'streak7' },
  { id: 'habito-de-hierro', type: 4, name: 'Hábito de hierro', emoji: '🏆', description: 'Un mes entero sin soltar la racha. Eso es disciplina.', condition: '30 días seguidos anotando', source: 'streak30' },
  { id: 'meta-cumplida', type: 5, name: 'Meta cumplida', emoji: '🏁', description: 'Pusiste una meta y la lograste.', condition: 'Completar una meta de ahorro', source: 'goal-done' },
  { id: 'ahorrador', type: 6, name: 'Ahorrador', emoji: '🐷', description: 'Cerraste un mes guardando al menos el 10% de lo que te entró.', condition: 'Cerrar un mes ahorrando 10% o más', source: 'save10' },
  { id: 'colchon', type: 7, name: 'Colchón', emoji: '🛟', description: 'Ya tienes un fondo para los imprevistos.', condition: 'Guardar algo en un fondo de imprevistos', source: 'emergency' },
  { id: 'estudioso', type: 8, name: 'Estudioso', emoji: '📚', description: 'Terminaste 3 lecciones y le sacaste jugo a lo que aprendiste.', condition: 'Completar 3 lecciones', source: 'lessons3' },
  { id: 'sabelotodo', type: 9, name: 'Sabelotodo', emoji: '🎓', description: 'Te pasaste todas las lecciones de la app.', condition: 'Completar todas las lecciones', source: 'lessons-all' },
  { id: 'contador', type: 10, name: 'Contador', emoji: '🧮', description: 'Cien movimientos anotados. Tus cuentas están al día.', condition: 'Anotar 100 movimientos', source: 'tx100' },
]

/** Insignias del catálogo que la persona ya ganó (según su juego local). */
export function earnedChainBadges(game: Pick<GameState, 'badges'>): ChainBadge[] {
  const earned = new Set(game.badges.filter((b) => b.earned).map((b) => b.id))
  return CHAIN_BADGES.filter((c) => earned.has(c.source))
}

/** Dirección pública de wallet con forma válida (0x + 40 hex). No verifica checksum. */
export const isWalletAddress = (s: string) => /^0x[a-fA-F0-9]{40}$/.test(s.trim())

/** Texto para mandarle al equipo. Solo lleva la dirección pública y los nombres de las insignias. */
export function badgeRequestText(address: string, badges: ChainBadge[]): string {
  return [
    'Hola equipo Myfinance. Quiero mis insignias en cadena.',
    `Mi dirección pública: ${address.trim()}`,
    'Insignias que ya gané:',
    ...badges.map((b) => `• ${b.name} (${b.id})`),
    'Gracias!',
  ].join('\n')
}
