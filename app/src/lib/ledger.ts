import Dexie from 'dexie'
import { db, type Tx, type Transfer } from './db'
import {
  type Draft,
  type LedgerEntry,
  type ChainReport,
  ZERO,
  dayKey,
  hashTransfer,
  hashTx,
  makeEntry,
  merkleRoot,
  transferRef,
  txRef,
  verifyChain,
  yieldToUi,
} from './ledgerCore'

export { explainBreak, type ChainReport } from './ledgerCore'

/**
 * HISTORIAL VERIFIABLE — libro de solo-añadir, local a cada dispositivo. (Formato y huellas: ledgerCore.ts.)
 *
 * Decisiones de diseño
 *  1. Solo se añade. Editar o borrar un movimiento NO reescribe nada: añade una entrada "edit"/"del" que apunta
 *     (amends) a la entrada anterior de ese movimiento. Lo que la persona hace de forma legítima solo alarga la cadena.
 *  2. Una cadena POR DISPOSITIVO. El libro NO viaja en el respaldo ni en la sincronización (backup.ts/cloud.ts
 *     no lo tocan): así dos dispositivos nunca pueden crear ramas de una misma cadena. Cada uno tiene la suya y
 *     sus propios sellos (anchor.ts usa el id de dispositivo en el documento del sello).
 *  3. Restaurar un respaldo o recibir datos del otro dispositivo (restorePayload) reemplaza las tablas de datos,
 *     pero la tabla `ledger` no está en esa lista: sobrevive intacta. Al notar que los movimientos cambiaron sin
 *     pasar por la app, reconcileLedger() NO da alarma: añade entradas `src:'obs'` (visibles, contadas aparte)
 *     o `delete`, y la cadena sigue válida. Por eso no hay falsos positivos por sincronizar o restaurar.
 *  4. Lo que SÍ se detecta: cambiar, quitar, insertar o reordenar entradas del libro, o que el libro de un día
 *     no coincida con la raíz que ya se selló en la nube con hora del servidor (anchor.ts).
 *     Lo que NO se puede detectar: que alguien edite un movimiento a escondidas ANTES de que se selle ese día,
 *     o que borre el libro entero. La cadena prueba "no se reescribió lo ya anotado y sellado", no "nadie editó".
 *  5. Un cambio de dueño (otra persona inicia sesión en el mismo teléfono) reinicia el libro: es de otra persona.
 *  6. Rendimiento: huellas y escrituras por lotes de 250, cediendo la pantalla entre lote y lote.
 *     Las escrituras de las enmiendas van DESPUÉS de la transacción del movimiento (si fallan, el siguiente
 *     reconcileLedger() las pone al día como 'obs'); así la app nunca falla por culpa del libro.
 */

const OWNER_KEY = 'myfinance:ledger-owner'
const UID_KEY = 'myfinance:uid'
const CHUNK = 250

const ls = {
  get(k: string) {
    try {
      return localStorage.getItem(k)
    } catch {
      return null
    }
  },
  set(k: string, v: string) {
    try {
      localStorage.setItem(k, v)
    } catch {
      /* sin almacenamiento */
    }
  },
}

/* ───────────── Cola y caché ───────────── */

let queue: Promise<unknown> = Promise.resolve()
/**
 * Todas las escrituras al libro pasan de a una (y entre pestañas, por la comprobación de la última entrada).
 * ignoreTransaction: si el gancho se llama dentro de una transacción de Dexie de otro módulo, el libro no se mete en ella.
 */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const step = () => Dexie.ignoreTransaction(fn)
  const run = queue.then(step, step)
  queue = run.catch(() => undefined)
  return run
}

interface Latest {
  hash: string
  data: string | null
}
const cache = { seq: 0, hash: ZERO, at: 0, latest: new Map<string, Latest>() }
const resetCache = () => {
  cache.seq = 0
  cache.hash = ZERO
  cache.at = 0
  cache.latest = new Map()
}

/** Pone al día la caché con lo que haya en el libro (incluidas entradas de otra pestaña). Solo dentro de `serial`. */
async function syncCache() {
  const tail = await db.ledger.orderBy('seq').last()
  if (!tail) {
    resetCache()
    return
  }
  if (tail.seq < cache.seq) resetCache()
  while (cache.seq < tail.seq) {
    const page = await db.ledger.where('seq').above(cache.seq).limit(1000).toArray()
    if (page.length === 0) break
    for (const e of page) {
      cache.latest.set(e.ref, { hash: e.hash, data: e.data })
      cache.seq = e.seq
      cache.hash = e.hash
      cache.at = e.at
    }
  }
}

/** Si ahora usa la app otra persona, el libro anterior no es suyo: se empieza uno nuevo. */
async function guardOwner() {
  const uid = ls.get(UID_KEY)
  if (!uid) return
  const owner = ls.get(OWNER_KEY)
  if (owner === uid) return
  if (owner !== null) {
    await db.ledger.clear()
    resetCache()
  }
  ls.set(OWNER_KEY, uid)
}

type DraftIn = Omit<Draft, 'amends'>

/** Añade entradas al final del libro. Dentro de `serial`. Reintenta si otra pestaña escribió en medio. */
async function appendDrafts(drafts: DraftIn[]): Promise<number> {
  if (drafts.length === 0) return 0
  for (let attempt = 0; attempt < 5; attempt++) {
    await syncCache()
    const entries: LedgerEntry[] = []
    const tail = { seq: cache.seq, hash: cache.hash, at: cache.at }
    const pending = new Map<string, string>()
    const now = Date.now()
    for (const d of drafts) {
      const amends = pending.get(d.ref) ?? cache.latest.get(d.ref)?.hash ?? null
      const e = await makeEntry({ ...d, amends }, tail, now)
      entries.push(e)
      pending.set(d.ref, e.hash)
      tail.seq = e.seq
      tail.hash = e.hash
      tail.at = e.at
    }
    const ok = await db.transaction('rw', db.ledger, async () => {
      const last = await db.ledger.orderBy('seq').last()
      if ((last?.seq ?? 0) !== cache.seq) return false
      await db.ledger.bulkAdd(entries)
      return true
    })
    if (ok) {
      for (const e of entries) cache.latest.set(e.ref, { hash: e.hash, data: e.data })
      cache.seq = tail.seq
      cache.hash = tail.hash
      cache.at = tail.at
      return entries.length
    }
    resetCache()
  }
  throw new Error('No se pudo anotar en el libro')
}

/* ───────────── Ganchos (los llama transactions.ts y money.ts) ───────────── */

/**
 * Anota un cambio de UN movimiento. `before` es lo que la app creía que había antes (para detectar si el
 * libro iba atrasado y anotar primero esa diferencia como 'obs'). `after` null = borrado.
 */
function record(ref: string, before: string | undefined, after: string | null): Promise<void> {
  return serial(async () => {
    await guardOwner()
    await syncCache()
    const last = cache.latest.get(ref)
    let known = last && last.data !== null ? last.data : null
    const drafts: DraftIn[] = []
    // El libro iba atrasado respecto a lo que la app tenía: ponerlo al día antes de la enmienda
    if (before !== undefined && known !== before) {
      drafts.push({ kind: known === null ? 'add' : 'edit', src: 'obs', ref, data: before })
      known = before
    }
    // Si ya está anotado tal cual (p. ej. lo adelantó reconcileLedger), no se repite
    if (after !== known) drafts.push({ kind: after === null ? 'del' : known === null ? 'add' : 'edit', src: 'app', ref, data: after })
    await appendDrafts(drafts)
  }).catch(() => undefined) // el libro nunca debe romper la app: reconcileLedger() lo pone al día después
}

export async function recordTxAdded(tx: Tx) {
  await record(txRef(tx.id), undefined, await hashTx(tx)).catch(() => undefined)
}
export async function recordTxEdited(old: Tx, next: Tx) {
  await record(txRef(next.id), await hashTx(old), await hashTx(next)).catch(() => undefined)
}
export async function recordTxDeleted(tx: Tx) {
  await record(txRef(tx.id), await hashTx(tx), null).catch(() => undefined)
}
export async function recordTransferAdded(tr: Transfer) {
  await record(transferRef(tr.id), undefined, await hashTransfer(tr)).catch(() => undefined)
}

/* ───────────── Poner al día: libro retroactivo y cambios que llegaron de fuera ───────────── */

export interface ReconcileResult {
  added: number
  genesis: number
}

let reconciling: Promise<ReconcileResult> | null = null

/**
 * Compara los movimientos que hay AHORA con lo último anotado en el libro y añade lo que falte:
 *  - libro vacío → todos los movimientos existentes entran como 'genesis' (el libro retroactivo);
 *  - movimiento nuevo o cambiado sin pasar por los ganchos (sincronización, respaldo, edición directa) → 'obs';
 *  - movimiento que ya no está → 'del' (obs).
 * Va por lotes y cede la pantalla entre uno y otro. Si ya hay una corriendo, devuelve esa misma.
 */
export function reconcileLedger(onProgress?: (done: number, total: number) => void): Promise<ReconcileResult> {
  reconciling ??= doReconcile(onProgress).finally(() => {
    reconciling = null
  })
  return reconciling
}

async function doReconcile(onProgress?: (done: number, total: number) => void): Promise<ReconcileResult> {
  await serial(guardOwner)
  const [txs, trs] = await Promise.all([db.transactions.toArray(), db.transfers.toArray()])
  const total = txs.length + trs.length
  const wasEmpty = (await db.ledger.count()) === 0

  // 1) Huellas de lo que existe, por lotes
  const live: { ref: string; data: string }[] = []
  async function hashAll<T>(rows: T[], ref: (r: T) => string, hash: (r: T) => Promise<string>) {
    for (let i = 0; i < rows.length; i += CHUNK) {
      const part = rows.slice(i, i + CHUNK)
      const hs = await Promise.all(part.map(hash))
      part.forEach((r, j) => live.push({ ref: ref(r), data: hs[j] }))
      onProgress?.(live.length, total)
      await yieldToUi()
    }
  }
  await hashAll(txs, (t) => txRef(t.id), hashTx)
  await hashAll(trs, (t) => transferRef(t.id), hashTransfer)

  // 2) Escribir las diferencias, un lote por turno de la cola (así no se cruza con los ganchos)
  let added = 0
  let genesis = 0
  for (let i = 0; i < live.length; i += CHUNK) {
    const part = live.slice(i, i + CHUNK)
    await serial(async () => {
      await syncCache()
      const drafts: DraftIn[] = []
      for (const l of part) {
        const last = cache.latest.get(l.ref)
        if (last && last.data === l.data) continue
        const first = !last || last.data === null
        drafts.push({ kind: first ? 'add' : 'edit', src: wasEmpty && !last ? 'genesis' : 'obs', ref: l.ref, data: l.data })
      }
      const n = await appendDrafts(drafts)
      added += n
      if (wasEmpty) genesis += n
    })
    await yieldToUi()
  }

  // 3) Movimientos que el libro da por vivos y ya no existen (se vuelve a mirar cada uno antes de anotar el borrado)
  const liveRefs = new Set(live.map((l) => l.ref))
  await serial(syncCache)
  const gone = [...cache.latest].filter(([ref, l]) => l.data !== null && !liveRefs.has(ref)).map(([ref]) => ref)
  for (let i = 0; i < gone.length; i += CHUNK) {
    const part = gone.slice(i, i + CHUNK)
    const stillGone: string[] = []
    for (const ref of part) {
      const id = Number(ref.slice(3))
      const row = ref.startsWith('tx:') ? await db.transactions.get(id) : await db.transfers.get(id)
      if (!row) stillGone.push(ref)
    }
    await serial(async () => {
      await syncCache()
      added += await appendDrafts(stillGone.filter((r) => cache.latest.get(r)?.data !== null).map((ref) => ({ kind: 'del', src: 'obs', ref, data: null })))
    })
    await yieldToUi()
  }
  return { added, genesis }
}

/* ───────────── Verificación y raíces ───────────── */

export const readLedgerPage = (after: number, limit: number) => db.ledger.where('seq').above(after).limit(limit).toArray()

/** Recorre toda la cadena. No escribe nada. */
export function verifyLedger(onProgress?: (done: number) => void): Promise<ChainReport> {
  return verifyChain(readLedgerPage, onProgress)
}

/** Raíz de Merkle de las entradas de un día (AAAA-MM-DD), en orden. */
export async function dayRoot(day: string): Promise<{ root: string; n: number }> {
  const rows = await db.ledger.where('day').equals(day).sortBy('seq')
  return { root: await merkleRoot(rows.map((r) => r.hash)), n: rows.length }
}

/** Días que tienen entradas, de más viejo a más nuevo. */
export async function ledgerDays(): Promise<string[]> {
  return (await db.ledger.orderBy('day').uniqueKeys()).map(String).sort()
}

export const todayKey = () => dayKey(Date.now())

/* ───────────── Certificado ───────────── */

export interface Certificate {
  documento: string
  app: string
  creado: string
  estado: 'íntegro' | 'roto'
  entradas: number
  /** Cuántas son movimientos que ya existían al activar el libro */
  entradasIniciales: number
  /** Cuántas son cambios que llegaron por sincronización o respaldo */
  entradasObservadas: number
  desde: string | null
  hasta: string | null
  ultimaHuella: string
  /** Raíz de Merkle de TODAS las entradas */
  raiz: string
  /** Raíces de días ya selladas en la nube con hora del servidor */
  sellos: { dia: string; raiz: string; entradas: number }[]
  rompeEn?: number
  nota: string
}

export async function buildCertificate(report: ChainReport, seals: { day: string; root: string; n: number }[]): Promise<Certificate> {
  return {
    documento: 'Certificado de historial verificable',
    app: 'Myfinance',
    creado: new Date().toISOString(),
    estado: report.ok ? 'íntegro' : 'roto',
    entradas: report.total,
    entradasIniciales: report.genesis,
    entradasObservadas: report.observed,
    desde: report.firstAt ? new Date(report.firstAt).toISOString() : null,
    hasta: report.lastAt ? new Date(report.lastAt).toISOString() : null,
    ultimaHuella: report.head,
    raiz: await merkleRoot(report.hashes),
    sellos: seals.map((s) => ({ dia: s.day, raiz: s.root, entradas: s.n })),
    rompeEn: report.brokenAt?.seq,
    nota: 'Este certificado no contiene montos, notas ni categorías: solo huellas (SHA-256). Prueba que lo anotado no se reescribió, no que los datos sean verdad.',
  }
}

export function certificateText(c: Certificate): string {
  const fecha = (iso: string | null) => (iso ? new Date(iso).toLocaleString('es-CO') : '—')
  return [
    `${c.documento} — ${c.app}`,
    `Creado: ${fecha(c.creado)}`,
    `Estado: ${c.estado === 'íntegro' ? 'ÍNTEGRO (nadie tocó lo anotado)' : `ROTO en la entrada #${c.rompeEn}`}`,
    `Movimientos anotados: ${c.entradas} (desde ${fecha(c.desde)} hasta ${fecha(c.hasta)})`,
    `Raíz (huella de todo el historial): ${c.raiz}`,
    `Última huella: ${c.ultimaHuella}`,
    c.sellos.length ? `Días sellados en la nube: ${c.sellos.length} (el último: ${c.sellos[c.sellos.length - 1].dia}, raíz ${c.sellos[c.sellos.length - 1].raiz})` : 'Días sellados en la nube: ninguno todavía',
    '',
    c.nota,
  ].join('\n')
}
