import { describe, expect, it } from 'vitest'
import { ZERO, hashTx, makeEntry, merkleRoot, verifyChain, type Draft, type LedgerEntry } from '../ledgerCore'

const tx = { id: 1, type: 'expense', amount: 12_000, category: 'Comida', accountId: 1, date: 1_700_000_000_000 }

/** Arma un libro de n entradas de alta, cada una sobre un movimiento distinto. */
async function build(n: number): Promise<LedgerEntry[]> {
  const out: LedgerEntry[] = []
  let tail = { seq: 0, hash: ZERO, at: 0 }
  for (let i = 1; i <= n; i++) {
    const draft: Draft = { kind: 'add', src: 'app', ref: `tx:${i}`, data: await hashTx({ ...tx, id: i }), amends: null }
    const e = await makeEntry(draft, tail, 1_700_000_000_000 + i * 1000)
    out.push(e)
    tail = { seq: e.seq, hash: e.hash, at: e.at }
  }
  return out
}

const reader = (entries: LedgerEntry[]) => async (after: number, limit: number) => entries.filter((e) => e.seq > after).slice(0, limit)

describe('historial verificable', () => {
  it('una cadena intacta se verifica', async () => {
    const entries = await build(5)
    const r = await verifyChain(reader(entries))
    expect(r.ok).toBe(true)
    expect(r.total).toBe(5)
    expect(r.head).toBe(entries[4].hash)
  })

  it('detecta una entrada modificada', async () => {
    const entries = await build(5)
    entries[2] = { ...entries[2], data: 'otra-cosa' }
    const r = await verifyChain(reader(entries))
    expect(r.ok).toBe(false)
    expect(r.brokenAt).toEqual({ seq: 3, reason: 'hash' })
  })

  it('detecta una entrada borrada', async () => {
    const entries = await build(5)
    entries.splice(1, 1)
    const r = await verifyChain(reader(entries))
    expect(r.ok).toBe(false)
    expect(r.brokenAt?.reason).toBe('seq')
  })

  it('una enmienda debe apuntar a la versión anterior del mismo movimiento', async () => {
    const entries = await build(2)
    const tail = { seq: 2, hash: entries[1].hash, at: entries[1].at }
    const good = await makeEntry({ kind: 'edit', src: 'app', ref: 'tx:1', data: await hashTx({ ...tx, id: 1, amount: 5 }), amends: entries[0].hash }, tail, tail.at + 1)
    expect((await verifyChain(reader([...entries, good]))).ok).toBe(true)
    const bad = await makeEntry({ kind: 'edit', src: 'app', ref: 'tx:1', data: 'x', amends: entries[1].hash }, tail, tail.at + 1)
    expect((await verifyChain(reader([...entries, bad]))).brokenAt?.reason).toBe('amends')
  })

  it('la fecha nunca retrocede aunque el reloj se atrase', async () => {
    const entries = await build(1)
    const next = await makeEntry({ kind: 'add', src: 'app', ref: 'tx:9', data: null, amends: null }, { seq: 1, hash: entries[0].hash, at: entries[0].at }, 5)
    expect(next.at).toBe(entries[0].at)
  })

  it('la raíz de Merkle es estable y cambia si cambia una huella', async () => {
    const a = (await build(7)).map((e) => e.hash)
    expect(await merkleRoot(a)).toBe(await merkleRoot([...a]))
    expect(await merkleRoot([...a.slice(0, 3), 'f'.repeat(64), ...a.slice(4)])).not.toBe(await merkleRoot(a))
    expect(await merkleRoot([])).toBe(ZERO)
  })
})
