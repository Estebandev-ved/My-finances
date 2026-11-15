/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { addDoc, collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/** Reglas de `marketNews` contra el emulador. Solo corre si el emulador está activo:  npm run test:emulator */
const host = process.env.FIRESTORE_EMULATOR_HOST

describe.skipIf(!host)('titulares de Mercado hoy (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-news-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'members', 'amiga'), { joinedAt: 1 })
      await setDoc(doc(ctx.firestore(), 'marketNews', 'n1'), { title: 't', summary: 's', url: '', source: '', lesson: '', at: 1 })
    })
  })

  const owner = () => env.authenticatedContext('owner', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()
  const amiga = () => env.authenticatedContext('amiga', { email: 'amiga@mail.com', email_verified: true }).firestore()
  const visitor = () => env.authenticatedContext('otro', { email: 'otro@mail.com', email_verified: true }).firestore()
  const good = { title: 'El dólar bajó', summary: 'Lo importado puede abaratarse.', url: 'https://www.banrep.gov.co/x', source: 'BanRep', lesson: 'inflacion', at: Date.now() }

  it('los miembros leen; quien no es miembro no', async () => {
    await assertSucceeds(getDocs(collection(amiga(), 'marketNews')))
    await assertFails(getDocs(collection(visitor(), 'marketNews')))
  })

  it('solo el admin publica y borra', async () => {
    await assertSucceeds(addDoc(collection(owner(), 'marketNews'), good))
    await assertSucceeds(deleteDoc(doc(owner(), 'marketNews', 'n1')))
    await assertFails(addDoc(collection(amiga(), 'marketNews'), good))
    await assertFails(deleteDoc(doc(amiga(), 'marketNews', 'n1')))
  })

  it('exige la forma: campos exactos, largos y enlace https', async () => {
    await assertFails(addDoc(collection(owner(), 'marketNews'), { ...good, extra: 1 }))
    await assertFails(addDoc(collection(owner(), 'marketNews'), { ...good, title: '' }))
    await assertFails(addDoc(collection(owner(), 'marketNews'), { ...good, summary: 'a'.repeat(401) }))
    await assertFails(addDoc(collection(owner(), 'marketNews'), { ...good, url: 'http://inseguro.com' }))
    await assertSucceeds(addDoc(collection(owner(), 'marketNews'), { ...good, url: '' }))
  })
})
