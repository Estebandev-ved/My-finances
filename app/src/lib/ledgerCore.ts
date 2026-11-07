/**
 * Núcleo "puro" del historial verificable: formato de las entradas, huellas SHA-256, árbol de Merkle y
 * verificación de la cadena. No toca la base de datos ni la red, por eso se puede probar solo (ver el
 * script de pruebas) y reproducir por un tercero a partir del certificado.
 *
 * ── Cómo funciona ───────────────────────────────────────────────────────────────────────────────
 * Cada movimiento (ingreso, gasto, venta o traslado) deja una ENTRADA en un libro de solo-añadir:
 *   hash = SHA-256( ["myfinance-ledger-v1", seq, prev, kind, src, ref, data, amends, at, day] )
 *   - prev   = hash de la entrada anterior (la primera apunta a 64 ceros) → es la "cadena".
 *   - data   = SHA-256 de los campos canónicos del movimiento (nunca se guarda el monto ni la nota).
 *   - kind   = add (alta) | edit (enmienda) | del (borrado).
 *   - amends = hash de la entrada anterior DE ESE MISMO movimiento (null si es la primera). Editar o borrar
 *              nunca reescribe: añade una enmienda que apunta a la versión anterior.
 *   - src    = app (lo hizo la persona en esta app) | obs (el cambio llegó por sincronización/respaldo y se
 *              anotó al notarlo) | genesis (movimientos que ya existían cuando se activó el libro).
 * ────────────────────────────────────────────────────────────────────────────────────────────────
 */

export type EntryKind = 'add' | 'edit' | 'del'
export type EntrySrc = 'app' | 'obs' | 'genesis'

export interface LedgerEntry {
  /** Número de orden dentro de este dispositivo: 1, 2, 3… sin saltos */
  seq: number
  /** Cuándo se anotó (ms). Nunca retrocede de una entrada a la siguiente. */
  at: number
  /** Día local AAAA-MM-DD en que se anotó (entra en la huella: no cambia aunque cambie la zona horaria) */
  day: string
  kind: EntryKind
  src: EntrySrc
  /** "tx:12" o "tr:5" */
  ref: string
  /** Huella de los campos del movimiento; null si se borró */
  data: string | null
  /** Huella de la entrada anterior de este mismo movimiento */
  amends: string | null
  /** Huella de la entrada anterior del libro */
  prev: string
  hash: string
}

export const ZERO = '0'.repeat(64)
const VERSION = 'myfinance-ledger-v1'

const encoder = new TextEncoder()

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(text))
  let out = ''
  for (const b of new Uint8Array(buf)) out += b.toString(16).padStart(2, '0')
  return out
}

/** Deja pasar al navegador entre lotes para no congelar la pantalla. */
export const yieldToUi = () => new Promise<void>((r) => setTimeout(r, 0))

/** Día local AAAA-MM-DD */
export function dayKey(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/* ───────────── Campos canónicos de un movimiento ───────────── */

interface TxFields {
  id: number
  type: string
  amount: number
  category: string
  accountId: number
  note?: string
  date: number
  tags?: string[]
}
interface TransferFields {
  id: number
  date: number
  fromId: number
  toId: number
  amount: number
  note?: string
}

/**
 * Solo entran los campos que dicen "qué plata se movió": tipo, monto, categoría, cuenta, nota, fecha, etiquetas.
 * Quedan fuera el lugar, la foto y los productos (datos de apoyo que se editan por otros caminos).
 * Ausente y vacío cuentan igual (note undefined = ''), para no dar alarma por diferencias de forma.
 */
export const canonicalTx = (t: TxFields) => JSON.stringify(['tx', t.id, t.type, t.amount, t.category, t.accountId, t.note ?? '', t.date, t.tags ?? []])
export const canonicalTransfer = (t: TransferFields) => JSON.stringify(['tr', t.id, t.date, t.fromId, t.toId, t.amount, t.note ?? ''])

export const txRef = (id: number) => `tx:${id}`
export const transferRef = (id: number) => `tr:${id}`
export const hashTx = (t: TxFields) => sha256Hex(canonicalTx(t))
export const hashTransfer = (t: TransferFields) => sha256Hex(canonicalTransfer(t))

/* ───────────── Entradas ───────────── */

export interface Draft {
  kind: EntryKind
  src: EntrySrc
  ref: string
  data: string | null
  amends: string | null
}

const preimage = (e: Omit<LedgerEntry, 'hash'>) => JSON.stringify([VERSION, e.seq, e.prev, e.kind, e.src, e.ref, e.data, e.amends, e.at, e.day])

export async function entryHash(e: Omit<LedgerEntry, 'hash'>): Promise<string> {
  return sha256Hex(preimage(e))
}

/** Arma la siguiente entrada a partir de la última. `at` nunca retrocede (si el reloj del teléfono se atrasa, se mantiene). */
export async function makeEntry(d: Draft, tail: { seq: number; hash: string; at: number }, now: number): Promise<LedgerEntry> {
  const at = Math.max(now, tail.at)
  const base = { seq: tail.seq + 1, at, day: dayKey(at), kind: d.kind, src: d.src, ref: d.ref, data: d.data, amends: d.amends, prev: tail.hash }
  return { ...base, hash: await entryHash(base) }
}

/* ───────────── Árbol de Merkle ───────────── */
// hoja = SHA-256("leaf:" + hash de la entrada); nodo = SHA-256("node:" + izq + ":" + der).
// Si un nivel tiene cantidad impar, el último sube tal cual (no se duplica). Una sola hoja → su propia hoja es la raíz.

export async function merkleRoot(hashes: string[]): Promise<string> {
  if (hashes.length === 0) return ZERO
  let level: string[] = []
  for (let i = 0; i < hashes.length; i++) {
    level.push(await sha256Hex('leaf:' + hashes[i]))
    if (i % 500 === 499) await yieldToUi()
  }
  while (level.length > 1) {
    const next: string[] = []
    for (let i = 0; i < level.length; i += 2) {
      next.push(i + 1 < level.length ? await sha256Hex(`node:${level[i]}:${level[i + 1]}`) : level[i])
      if (i % 1000 === 998) await yieldToUi()
    }
    level = next
  }
  return level[0]
}

/* ───────────── Verificación de la cadena ───────────── */

export type BreakReason = 'seq' | 'link' | 'hash' | 'amends' | 'order'

export interface ChainReport {
  ok: boolean
  total: number
  /** Huella de la última entrada revisada correctamente */
  head: string
  firstAt: number | null
  lastAt: number | null
  /** Cuántas entradas son cambios que llegaron por sincronización o respaldo */
  observed: number
  /** Cuántas son movimientos que ya existían al activar el libro */
  genesis: number
  /** Primera entrada donde la cadena no cuadra */
  brokenAt?: { seq: number; reason: BreakReason }
  /** Huellas de todas las entradas válidas (para calcular la raíz) */
  hashes: string[]
}

/**
 * Recorre el libro entero en lotes y comprueba, en cada entrada: que el orden no tenga saltos, que apunte a la
 * anterior, que su huella se recalcule igual, y que cada enmienda apunte a la versión previa de ese movimiento.
 * `readPage(afterSeq, limit)` devuelve las siguientes entradas en orden.
 */
export async function verifyChain(readPage: (afterSeq: number, limit: number) => Promise<LedgerEntry[]>, onProgress?: (done: number) => void): Promise<ChainReport> {
  const report: ChainReport = { ok: true, total: 0, head: ZERO, firstAt: null, lastAt: null, observed: 0, genesis: 0, hashes: [] }
  const latest = new Map<string, string>()
  let expectSeq = 1
  let prevHash = ZERO
  let prevAt = -Infinity
  let after = 0
  const fail = (seq: number, reason: BreakReason) => {
    report.ok = false
    report.brokenAt = { seq, reason }
    return report
  }
  for (;;) {
    const page = await readPage(after, 400)
    if (page.length === 0) break
    for (const e of page) {
      if (e.seq !== expectSeq) return fail(e.seq, 'seq')
      if (e.prev !== prevHash) return fail(e.seq, 'link')
      if (e.at < prevAt) return fail(e.seq, 'order')
      const { hash, ...rest } = e
      if ((await entryHash(rest)) !== hash) return fail(e.seq, 'hash')
      if ((latest.get(e.ref) ?? null) !== e.amends) return fail(e.seq, 'amends')
      latest.set(e.ref, e.hash)
      report.total++
      if (e.src === 'obs') report.observed++
      else if (e.src === 'genesis') report.genesis++
      report.firstAt ??= e.at
      report.lastAt = e.at
      report.hashes.push(e.hash)
      prevHash = e.hash
      prevAt = e.at
      expectSeq++
      after = e.seq
    }
    report.head = prevHash
    onProgress?.(report.total)
    await yieldToUi()
  }
  report.head = prevHash
  return report
}

/** Texto en lenguaje simple para cada tipo de ruptura. */
export function explainBreak(b: { seq: number; reason: BreakReason }): string {
  switch (b.reason) {
    case 'hash':
      return `La entrada #${b.seq} fue modificada después de anotarse: su huella ya no coincide.`
    case 'link':
      return `Antes de la entrada #${b.seq} falta o cambió una entrada: ya no encaja con la anterior.`
    case 'seq':
      return `En el lugar de la entrada #${b.seq} hay un salto: falta alguna entrada o sobra una.`
    case 'amends':
      return `La entrada #${b.seq} dice corregir una versión que no es la anterior de ese movimiento.`
    case 'order':
      return `La entrada #${b.seq} tiene una fecha anterior a la que la precede.`
  }
}
