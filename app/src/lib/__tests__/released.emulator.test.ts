/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/** Reglas de `released` e `inactivity` contra el emulador. Solo corre si el emulador está activo:  npm run test:emulator */
const host = process.env.FIRESTORE_EMULATOR_HOST

describe.skipIf(!host)('cupos liberados (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-released-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'released', 'ana'), { name: 'Ana', email: 'ana@mail.com', idle: 31, seatGiven: false })
      await setDoc(doc(ctx.firestore(), 'inactivity', 'ana'), { stage: 7, since: 1, sentAt: 1 })
      await setDoc(doc(ctx.firestore(), 'members', 'ana'), { at: 1 })
    })
  })

  const ana = () => env.authenticatedContext('ana').firestore()
  const anon = () => env.unauthenticatedContext().firestore()
  const admin = () => env.authenticatedContext('admin', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()

  it('solo el admin ve los cupos liberados', async () => {
    await assertSucceeds(getDoc(doc(admin(), 'released', 'ana')))
    await assertFails(getDoc(doc(ana(), 'released', 'ana')))
    await assertFails(getDoc(doc(anon(), 'released', 'ana')))
  })

  it('el admin solo puede marcar que dio el cupo; nadie más escribe', async () => {
    await assertSucceeds(updateDoc(doc(admin(), 'released', 'ana'), { seatGiven: true }))
    await assertFails(updateDoc(doc(admin(), 'released', 'ana'), { email: 'otro@mail.com' }))
    await assertFails(updateDoc(doc(ana(), 'released', 'ana'), { seatGiven: true }))
    await assertFails(setDoc(doc(ana(), 'released', 'nueva'), { name: 'x' }))
  })

  it('el seguimiento de avisos no lo lee ni lo escribe ninguna persona, ni el admin desde el navegador', async () => {
    await assertFails(getDoc(doc(ana(), 'inactivity', 'ana')))
    await assertFails(setDoc(doc(ana(), 'inactivity', 'ana'), { stage: 0 }))
    await assertFails(getDoc(doc(admin(), 'inactivity', 'ana')))
  })
})
