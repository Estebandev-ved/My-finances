import { useLiveQuery } from 'dexie-react-hooks'
import { totalAssets } from './assets'
import { db } from './db'
import { computeGame, useSavedGame, type GameState } from './game'
import { summarizeMoney } from './money'

/** Etapas del mundo: crece con el patrimonio (plata + cosas − deudas). Los umbrales son para jóvenes en Colombia. */
export interface Stage {
  id: number
  name: string
  /** Patrimonio mínimo (COP) para llegar a esta etapa */
  from: number
  /** Lo que se ve en la escena */
  scene: string
  /** Frase corta de la etapa */
  line: string
}

export const STAGES: Stage[] = [
  { id: 1, name: 'Una banca en el parque', from: -Infinity, scene: 'Una banca, un farol y un arbolito', line: 'Todo gran mundo empieza con un solo parque. Ya hiciste lo difícil: empezar.' },
  { id: 2, name: 'Tu carpa', from: 200_000, scene: 'Una carpa con fogata', line: 'Ya tienes dónde pasar la noche y una fogata propia. Va creciendo.' },
  { id: 3, name: 'Tu cuartico', from: 1_000_000, scene: 'Una casita con humo en la chimenea', line: 'Casita propia, con buzón y todo. Así se empieza.' },
  { id: 4, name: 'Casa con jardín', from: 3_000_000, scene: 'Casa con cerca, jardín y árbol', line: 'Ahora hay jardín, cerca y flores. Tu plata ya se nota.' },
  { id: 5, name: 'Casa con carro', from: 10_000_000, scene: 'Casa grande, garaje y carro', line: 'Garaje, carro y paneles solares. Estás armando algo serio.' },
  { id: 6, name: 'Tu edificio', from: 30_000_000, scene: 'Un edificio con bandera', line: 'Un edificio entero con tu bandera arriba. ¡Qué nivel!' },
  { id: 7, name: 'La torre', from: 100_000_000, scene: 'Una torre con cúpula dorada y fuegos artificiales', line: 'Cúpula dorada y fiesta todo el día. Llegaste a la cima del mundo.' },
]

export const stageFor = (net: number): Stage => [...STAGES].reverse().find((s) => net >= s.from) ?? STAGES[0]
export const nextStage = (net: number): Stage | null => STAGES.find((s) => s.from > net) ?? null

/** Series de objetos: completar una serie da un objeto especial. */
export type Series = 'jardin' | 'ahorro' | 'logros'
export const SERIES: { id: Series; name: string; reward: string }[] = [
  { id: 'jardin', name: 'Jardín', reward: 'butterflies' },
  { id: 'ahorro', name: 'Ahorro', reward: 'shootingstar' },
  { id: 'logros', name: 'Logros', reward: 'rainbow' },
]

/** Objetos del mundo: se ganan con hábitos y se reclaman con un toque. */
export interface Extra {
  id: string
  name: string
  /** Cómo se gana */
  how: string
  series: Series | 'premio'
  /** Los raros piden logros difíciles */
  rare: boolean
  /** Ya cumpliste lo que pide: se puede reclamar */
  ready: boolean
  /** Ya lo reclamaste: aparece en tu mundo */
  claimed: boolean
  /** Es lo mismo que `claimed`: lo que se ve en la escena */
  unlocked: boolean
  /** Avance hacia la meta de la misión */
  cur: number
  goal: number
  /** Dato corto de Tití que sale al reclamar */
  tip: string
  /** Desplazamientos posibles (px en la escena) para ponerlo donde quieras */
  slots: number[]
  /** Posición elegida (índice en `slots`) */
  slot: number
}

export interface WorldState {
  net: number
  stage: Stage
  next: Stage | null
  /** 0 a 1 hacia la siguiente etapa */
  progress: number
  extras: Extra[]
  /** Objetos listos para reclamar */
  readyCount: number
}

interface Habits {
  game: GameState
  hasSaving: boolean
  hasEmergency: boolean
  goalDone: boolean
  /** Objetos ya reclamados */
  claimed?: string[]
  /** Posición elegida por objeto */
  slots?: Record<string, number>
}

interface ItemDef {
  id: string
  name: string
  how: string
  series: Series | 'premio'
  rare?: boolean
  tip: string
  slots: number[]
  /** Avance actual y meta */
  progress: (h: Habits) => [number, number]
}

const flag = (v: boolean): [number, number] => [v ? 1 : 0, 1]
const earnedBadges = (h: Habits) => h.game.badges.filter((b) => b.earned).length

const ITEMS: ItemDef[] = [
  { id: 'garden', name: 'Jardín de flores', how: 'Llega a 7 días seguidos anotando', series: 'jardin', tip: 'Anotar a diario es como regar: un día no se nota, una semana sí.', slots: [0, 120, 230], progress: (h) => [Math.min(h.game.bestStreak, 7), 7] },
  { id: 'fruit', name: 'Árbol frutal', how: 'Llega a 14 días seguidos anotando', series: 'jardin', tip: 'Los hábitos dan fruto tarde: a las dos semanas ya casi no cuesta.', slots: [0, -70, -140], progress: (h) => [Math.min(h.game.bestStreak, 14), 14] },
  { id: 'fountain', name: 'Fuente de plaza', how: 'Llega a 30 días seguidos anotando', series: 'jardin', rare: true, tip: 'Un mes sin soltar la racha: eso es disciplina, no suerte.', slots: [0, -90, 90], progress: (h) => [Math.min(h.game.bestStreak, 30), 30] },
  { id: 'piggy', name: 'Cerdito ahorrador', how: 'Aparta plata en una meta o bolsillo de ahorro', series: 'ahorro', tip: 'Apartar apenas te llega la plata funciona mejor que ahorrar lo que sobre.', slots: [0, 110, 200], progress: (h) => flag(h.hasSaving) },
  { id: 'shield', name: 'Paraguas del colchón', how: 'Guarda algo en un fondo de imprevistos', series: 'ahorro', tip: 'Un colchón de 1 a 3 meses de gastos te evita endeudarte por un imprevisto.', slots: [0, 140, 240], progress: (h) => flag(h.hasEmergency) },
  { id: 'balloons', name: 'Globos de meta cumplida', how: 'Cumple una meta de ahorro', series: 'ahorro', tip: 'Celebrar una meta cumplida ayuda a querer la siguiente.', slots: [0, 80, 160], progress: (h) => flag(h.goalDone) },
  { id: 'flag', name: 'Bandera con estrella', how: 'Sube al nivel 5', series: 'logros', tip: 'El nivel sube con constancia, no con montos: todos parten igual.', slots: [0, -90, -180], progress: (h) => [Math.min(h.game.level, 5), 5] },
  { id: 'lanterns', name: 'Faroles de colores', how: 'Completa 3 lecciones', series: 'logros', tip: 'Aprender 30 segundos al día suma más que una clase larga al año.', slots: [0, 70, 150], progress: (h) => [Math.min(h.game.lessonsDone, 3), 3] },
  { id: 'trophy', name: 'Trofeo de plata', how: 'Gana 8 insignias', series: 'logros', rare: true, tip: 'Cada insignia es un hábito que ya tienes. Mira cuántos juntaste.', slots: [0, -80, 80], progress: (h) => [Math.min(earnedBadges(h), 8), 8] },
]

/** Premios por completar una serie (no se ganan de otra forma). */
const REWARDS: ItemDef[] = [
  { id: 'butterflies', name: 'Mariposas', how: 'Reclama todo el Jardín', series: 'premio', rare: true, tip: 'Cuando juntas varios hábitos aparece algo que no esperabas: eso es el interés compuesto.', slots: [0, 80, -80], progress: () => [0, 1] },
  { id: 'shootingstar', name: 'Estrella fugaz', how: 'Reclama todo Ahorro', series: 'premio', rare: true, tip: 'Pide un deseo: el mejor es pagarte a ti primero.', slots: [0, -90, 90], progress: () => [0, 1] },
  { id: 'rainbow', name: 'Arcoíris', how: 'Reclama todos los Logros', series: 'premio', rare: true, tip: 'Llegar aquí no fue suerte: fueron muchos días de decidir bien.', slots: [0, -40, 40], progress: () => [0, 1] },
]

export const ITEM_IDS = [...ITEMS, ...REWARDS].map((i) => i.id)

/** Los objetos de un mundo ajeno (solo ids): sirve para dibujarlo; los ids raros se ignoran. */
export function extrasFromIds(ids: string[]): Extra[] {
  const known = new Set(ITEM_IDS)
  const have = new Set(ids.filter((i) => known.has(i)))
  return [...ITEMS, ...REWARDS].map((d) => ({ id: d.id, name: d.name, how: d.how, series: d.series, rare: !!d.rare, ready: false, claimed: have.has(d.id), unlocked: have.has(d.id), cur: 0, goal: 1, tip: d.tip, slots: d.slots, slot: 0 }))
}

export function computeWorld(net: number, h: Habits): WorldState {
  const stage = stageFor(net)
  const next = nextStage(net)
  const progress = next ? Math.max(0, Math.min(1, (net - Math.max(0, stage.from === -Infinity ? 0 : stage.from)) / (next.from - Math.max(0, stage.from === -Infinity ? 0 : stage.from)))) : 1
  const claimedSet = new Set(h.claimed ?? [])
  const slotOf = (d: ItemDef) => {
    const s = h.slots?.[d.id] ?? 0
    return Number.isInteger(s) && s >= 0 && s < d.slots.length ? s : 0
  }
  const build = (d: ItemDef, cur: number, goal: number, ready: boolean): Extra => {
    const claimed = claimedSet.has(d.id)
    return { id: d.id, name: d.name, how: d.how, series: d.series, rare: !!d.rare, ready: ready && !claimed, claimed, unlocked: claimed, cur, goal, tip: d.tip, slots: d.slots, slot: slotOf(d) }
  }
  const base = ITEMS.map((d) => {
    const [cur, goal] = d.progress(h)
    return build(d, cur, goal, cur >= goal)
  })
  const rewards = REWARDS.map((d) => {
    const series = SERIES.find((s) => s.reward === d.id)!
    const members = ITEMS.filter((i) => i.series === series.id)
    const got = members.filter((m) => claimedSet.has(m.id)).length
    return build(d, got, members.length, got >= members.length)
  })
  const extras = [...base, ...rewards]
  return { net, stage, next, progress, extras, readyCount: extras.filter((e) => e.ready).length }
}

/** El mundo de la persona en vivo (undefined mientras carga). Todo se calcula en el teléfono. */
export function useWorld(): WorldState | undefined {
  const saved = useSavedGame()
  return useLiveQuery(async () => {
    const [accounts, pockets, loans, assets, debts, txs, goals] = await Promise.all([db.accounts.toArray(), db.pockets.toArray(), db.loans.toArray(), db.assets.toArray(), db.debts.toArray(), db.transactions.toArray(), db.goals.toArray()])
    const net = Math.round(summarizeMoney(accounts, pockets, loans).total + totalAssets(assets) - debts.reduce((s, d) => s + d.owed, 0))
    const game = computeGame({ txs, goals, pockets, lessons: saved.lessons, claimed: saved.claimed, now: Date.now() })
    return computeWorld(net, {
      game,
      claimed: saved.items,
      slots: saved.slots,
      hasSaving: goals.some((g) => g.saved > 0) || pockets.some((p) => p.kind === 'save' && (p.saved ?? 0) > 0),
      hasEmergency: [...goals.map((g) => ({ n: g.name, s: g.saved })), ...pockets.filter((p) => p.kind === 'save').map((p) => ({ n: p.name, s: p.saved ?? 0 }))].some((x) => /emergencia|imprevisto|colch[oó]n/i.test(x.n) && x.s > 0),
      goalDone: goals.some((g) => g.target > 0 && g.saved >= g.target),
    })
  }, [saved])
}
