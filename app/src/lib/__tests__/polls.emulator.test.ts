/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp, setDoc, where } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/** Reglas de `polls` y `pollStats` contra el emulador. Solo corre si el emulador está activo:  npm run test:emulator */
const host = process.env.FIRESTORE_EMULATOR_HOST
const good = (uid: string, poll = 'helps', extra: Record<string, unknown> = {}) => ({ uid, poll, value: 'yes', at: serverTimestamp(), ...extra })

describe.skipIf(!host)('polls (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-polls-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      for (const u of ['ana', 'beto']) await setDoc(doc(ctx.firestore(), 'members', u), { at: 1 })
    })
  })

  const as = (uid: string) => env.authenticatedContext(uid).firestore()
  const anon = () => env.unauthenticatedContext().firestore()
  const admin = () => env.authenticatedContext('admin', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()

  it('un miembro contesta una pregunta con su id uid_pregunta', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana')))
    await assertSucceeds(setDoc(doc(as('ana'), 'polls', 'ana_recommend'), good('ana', 'recommend', { value: 'no' })))
  })

  it('no se puede contestar a nombre de otra persona, ni con un id que no corresponde', async () => {
    await assertFails(setDoc(doc(as('beto'), 'polls', 'ana_helps'), good('ana')))
    await assertFails(setDoc(doc(as('beto'), 'polls', 'beto_helps'), good('ana')))
    await assertFails(setDoc(doc(as('ana'), 'polls', 'ana_otra'), good('ana', 'helps')))
    await assertFails(setDoc(doc(anon(), 'polls', 'ana_helps'), good('ana')))
  })

  it('solo admite sí, más o menos y no; sin campos de más', async () => {
    await assertFails(setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana', 'helps', { value: 'tal vez' })))
    await assertFails(setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana', 'helps', { text: 'hola' })))
    await assertFails(setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana', 'helps', { at: new Date(0) })))
  })

  it('no se puede cambiar una respuesta ya dada', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana')))
    await assertFails(setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana', 'helps', { value: 'no' })))
  })

  it('cada quien ve solo las suyas; el admin ve todas', async () => {
    await setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana'))
    await setDoc(doc(as('beto'), 'polls', 'beto_helps'), good('beto'))
    const mine = await assertSucceeds(getDocs(query(collection(as('ana'), 'polls'), where('uid', '==', 'ana'))))
    if (mine.size !== 1) throw new Error(`debía ver 1, vio ${mine.size}`)
    await assertFails(getDocs(collection(as('ana'), 'polls')))
    await assertFails(getDoc(doc(as('ana'), 'polls', 'beto_helps')))
    const all = await assertSucceeds(getDocs(collection(admin(), 'polls')))
    if (all.size !== 2) throw new Error(`el admin debía ver 2, vio ${all.size}`)
  })

  it('quien contestó puede borrar la suya', async () => {
    await setDoc(doc(as('ana'), 'polls', 'ana_helps'), good('ana'))
    await assertFails(deleteDoc(doc(as('beto'), 'polls', 'ana_helps')))
    await assertSucceeds(deleteDoc(doc(as('ana'), 'polls', 'ana_helps')))
  })

  it('los resultados sumados los lee cualquiera (uno por uno) y solo el admin los escribe', async () => {
    await assertSucceeds(setDoc(doc(admin(), 'pollStats', 'summary'), { n: 12 }))
    await assertSucceeds(getDoc(doc(anon(), 'pollStats', 'summary')))
    await assertFails(setDoc(doc(as('ana'), 'pollStats', 'summary'), { n: 99 }))
    await assertFails(getDocs(collection(anon(), 'pollStats')))
  })
})
