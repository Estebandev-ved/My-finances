/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, runTransaction, setDoc, type Firestore } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { MAX_BACKUP_BYTES, PART_SIZE, headRef, partRef, readBackupJson, writeBackupDoc, type BackupHead } from '../backupStore'

/**
 * Prueba la copia en pedazos contra el emulador de Firestore, con las reglas reales (firestore.rules).
 * Solo corre si el emulador está activo:  npm run test:emulator
 */
const host = process.env.FIRESTORE_EMULATOR_HOST
const UID = 'ana'

describe.skipIf(!host)('copia de seguridad en pedazos (emulador de Firestore)', () => {
  let env: RulesTestEnvironment
  let db: Firestore

  const save = (fs: Firestore, uid: string, json: string, device = 'dev-1') =>
    runTransaction(fs, async (tx) => {
      const cur = await tx.get(headRef(fs, uid))
      const head = cur.exists() ? (cur.data() as BackupHead) : null
      writeBackupDoc(fs, tx, uid, json, (head?.rev ?? 0) + 1, head?.parts ?? 0, device)
    })

  const load = async (fs: Firestore, uid: string) => {
    const snap = await getDoc(headRef(fs, uid))
    return { head: snap.data() as BackupHead, json: await readBackupJson(fs, uid, snap.data() as BackupHead) }
  }

  const exists = async (fs: Firestore, uid: string, i: number) => (await getDoc(partRef(fs, uid, i))).exists()
  const text = (n: number, ch = 'a') => ch.repeat(n)

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-backup-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })

  afterAll(async () => {
    await env?.cleanup()
  })

  beforeEach(async () => {
    await env.clearFirestore()
    // Ana es miembro del piloto (las reglas lo exigen para usar su respaldo)
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'members', UID), { code: 'AUTO', name: 'Ana', email: 'ana@x.co', joinedAt: new Date() })
    })
    db = env.authenticatedContext(UID, { email: 'ana@x.co', email_verified: true }).firestore() as unknown as Firestore
  })

  it('una copia pequeña va en un solo documento', async () => {
    await assertSucceeds(save(db, UID, text(1_000)))
    const { head, json } = await load(db, UID)
    expect(head.json).toHaveLength(1_000)
    expect(head.parts).toBeUndefined()
    expect(json).toBe(text(1_000))
    expect(await exists(db, UID, 0)).toBe(false)
  })

  it('una copia grande se parte y se arma idéntica', async () => {
    const big = Array.from({ length: 700_000 }, (_, i) => String.fromCharCode(97 + (i % 26))).join('')
    await assertSucceeds(save(db, UID, big))
    const { head, json } = await load(db, UID)
    expect(head.json).toBeUndefined()
    expect(head.parts).toBe(3)
    expect(json).toBe(big)
    expect(await exists(db, UID, 2)).toBe(true)
    expect(await exists(db, UID, 3)).toBe(false)
  })

  it('con letras de varios bytes cada pedazo sigue cabiendo en 1 MB', async () => {
    const wide = text(PART_SIZE * 2, '日') // 3 bytes por carácter
    await assertSucceeds(save(db, UID, wide))
    expect((await load(db, UID)).json).toBe(wide)
  })

  it('al achicarse la copia se borran los pedazos que sobran', async () => {
    await save(db, UID, text(700_000)) // 3 pedazos
    await save(db, UID, text(400_000)) // 2 pedazos
    expect(await exists(db, UID, 2)).toBe(false)
    expect(await exists(db, UID, 1)).toBe(true)
    await save(db, UID, text(500)) // vuelve a un solo documento
    const { head, json } = await load(db, UID)
    expect(head.parts).toBeUndefined()
    expect(json).toBe(text(500))
    expect(await exists(db, UID, 0)).toBe(false)
    expect(await exists(db, UID, 1)).toBe(false)
  })

  it('el número de versión sube en cada guardado', async () => {
    await save(db, UID, text(10))
    await save(db, UID, text(PART_SIZE + 5))
    await save(db, UID, text(10))
    expect((await load(db, UID)).head.rev).toBe(3)
  })

  it('una copia mayor al máximo se rechaza sin escribir nada', async () => {
    await expect(save(db, UID, text(MAX_BACKUP_BYTES + 1))).rejects.toThrow(/demasiado grandes/)
    expect((await getDoc(headRef(db, UID))).exists()).toBe(false)
    expect(await exists(db, UID, 0)).toBe(false)
  })

  it('si falta un pedazo, avisa en vez de armar una copia rota', async () => {
    await save(db, UID, text(700_000))
    await env.withSecurityRulesDisabled(async (ctx) => {
      const { deleteDoc } = await import('firebase/firestore')
      await deleteDoc(partRef(ctx.firestore() as unknown as Firestore, UID, 1))
    })
    const head = (await getDoc(headRef(db, UID))).data() as BackupHead
    await expect(readBackupJson(db, UID, head)).rejects.toThrow(/incompleta/)
  })

  it('otra persona no puede leer ni escribir los pedazos de Ana', async () => {
    await save(db, UID, text(700_000))
    const other = env.authenticatedContext('beto', { email: 'beto@x.co', email_verified: true }).firestore() as unknown as Firestore
    await assertFails(getDoc(partRef(other, UID, 0)))
    await assertFails(setDoc(partRef(other, UID, 0), { json: 'x' }))
    await assertFails(getDoc(headRef(other, UID)))
  })

  it('quien no es miembro del piloto no puede guardar su copia', async () => {
    const stranger = env.authenticatedContext('carlos', { email: 'carlos@x.co', email_verified: true }).firestore() as unknown as Firestore
    await assertFails(save(stranger, 'carlos', text(700_000)))
  })

  it('sin iniciar sesión no se lee nada', async () => {
    await save(db, UID, text(700_000))
    const anon = env.unauthenticatedContext().firestore() as unknown as Firestore
    await assertFails(getDoc(partRef(anon, UID, 0)))
  })
})
