/** Duelo relámpago: "¿cuál cuesta más?". Parejas de la vida diaria donde la respuesta no admite duda. */
export interface DuelPair {
  /** Lo que cuesta menos */
  small: string
  /** Lo que cuesta más */
  big: string
}

export const DUEL_BANK: DuelPair[] = [
  { small: 'Un tinto en la calle', big: 'Un almuerzo corriente' },
  { small: 'Un pasaje de bus urbano', big: 'Una carrera de taxi de 15 minutos' },
  { small: 'Una gaseosa personal', big: 'Una pizza familiar' },
  { small: 'Una recarga de celular de $5.000', big: 'Un plan de celular por un mes' },
  { small: 'Un tinto', big: 'Una entrada a cine' },
  { small: 'Un domicilio de comida', big: 'El mercado de una semana para dos' },
  { small: 'Un mes de Netflix', big: 'El arriendo de una pieza' },
  { small: 'Un par de medias', big: 'Un par de tenis de marca' },
  { small: 'Una cerveza en tienda', big: 'Un corte de pelo en barbería' },
  { small: 'Unos audífonos básicos', big: 'Un celular nuevo de gama media' },
  { small: 'Un mes de Spotify', big: 'Un mes de gimnasio' },
  { small: 'Un helado', big: 'La factura de energía de un mes' },
  { small: 'Un pasaje de Transmilenio', big: 'Un bus intermunicipal Bogotá–Medellín' },
]

export interface DuelQuestion {
  a: string
  b: string
  /** Cuál de las dos cuesta más */
  answer: 'a' | 'b'
}

export const DUEL_LENGTH = 5

/** Generador determinista (mulberry32) para que el mismo día salgan las mismas preguntas. */
function seeded(seed: number) {
  let t = seed >>> 0
  return () => {
    t = (t + 0x6d2b79f5) >>> 0
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

/** Las 5 preguntas del día (AAAA-MM-DD): siempre las mismas para el mismo día, con el lado correcto repartido al azar. */
export function duelOfDay(day: string): DuelQuestion[] {
  const rnd = seeded(Number(day.replace(/-/g, '')))
  const pool = [...DUEL_BANK]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, DUEL_LENGTH).map((p) => (rnd() < 0.5 ? { a: p.big, b: p.small, answer: 'a' } : { a: p.small, b: p.big, answer: 'b' }))
}

export const duelVerdict = (score: number) =>
  score === DUEL_LENGTH ? '¡Perfecto! Tienes el ojo clínico para los precios.' : score >= 3 ? 'Bien. Sabes más de plata de lo que crees.' : 'Aprendiste algo: mirar precios todos los días entrena el ojo.'
