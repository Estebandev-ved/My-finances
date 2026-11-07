/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/** Reglas de `appErrors` contra el emulador. Solo corre si el emulador está activo:  npm run test:emulator */
const host = process.env.FIRESTORE_EMULATOR_HOST
const good = (extra: Record<string, unknown> = {}) => ({ msg: 'TypeError: x is undefined', where: '/', v: 'abc123', via: 'web', at: serverTimestamp(), ...extra })

describe.skipIf(!host)('appErrors (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-errors-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'members', 'ana'), { at: 1 })
    })
  })

  const ana = () => env.authenticatedContext('ana').firestore()
  const intruso = () => env.authenticatedContext('intruso').firestore()
  const anon = () => env.unauthenticatedContext().firestore()
  const admin = () => env.authenticatedContext('admin', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()

  it('un miembro avisa un error', async () => {
    await assertSucceeds(addDoc(collection(ana(), 'appErrors'), good()))
  })

  it('sin sesión o sin ser miembro no se puede', async () => {
    await assertFails(addDoc(collection(anon(), 'appErrors'), good()))
    await assertFails(addDoc(collection(intruso(), 'appErrors'), good()))
  })

  it('no admite campos de más (nada de uid, correo o datos) ni valores malos', async () => {
    await assertFails(addDoc(collection(ana(), 'appErrors'), good({ uid: 'ana' })))
    await assertFails(addDoc(collection(ana(), 'appErrors'), good({ email: 'a@b.co' })))
    await assertFails(addDoc(collection(ana(), 'appErrors'), good({ msg: '' })))
    await assertFails(addDoc(collection(ana(), 'appErrors'), good({ msg: 'x'.repeat(300) })))
    await assertFails(addDoc(collection(ana(), 'appErrors'), good({ via: 'otro' })))
    await assertFails(addDoc(collection(ana(), 'appErrors'), good({ at: new Date(0) })))
  })

  it('solo el admin los lee y los borra', async () => {
    await addDoc(collection(ana(), 'appErrors'), good())
    await assertFails(getDocs(collection(ana(), 'appErrors')))
    await assertFails(getDocs(collection(anon(), 'appErrors')))
    const list = await assertSucceeds(getDocs(collection(admin(), 'appErrors')))
    await assertFails(deleteDoc(doc(ana(), 'appErrors', list.docs[0].id)))
    await assertSucceeds(deleteDoc(doc(admin(), 'appErrors', list.docs[0].id)))
  })
})
