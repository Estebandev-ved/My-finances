/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/**
 * Prueba la regla de `widgetState` (widget del APK) contra el emulador de Firestore, con las reglas reales.
 * Solo corre si el emulador está activo:  npm run test:emulator
 */
const host = process.env.FIRESTORE_EMULATOR_HOST
const CODE = 'a'.repeat(32)
const OTHER = 'b'.repeat(32)
const good = (uid: string) => ({ uid, streak: 5, loggedToday: true, day: '2026-11-02', at: Date.now() })

describe.skipIf(!host)('widgetState (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-widget-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
  })

  const ana = () => env.authenticatedContext('ana').firestore()
  const beto = () => env.authenticatedContext('beto').firestore()
  const anon = () => env.unauthenticatedContext().firestore()

  it('la dueña crea y actualiza su estado', async () => {
    await assertSucceeds(setDoc(doc(ana(), 'widgetState', CODE), good('ana')))
    await assertSucceeds(setDoc(doc(ana(), 'widgetState', CODE), { ...good('ana'), streak: 6 }))
  })

  it('sin sesión no puede escribir', async () => {
    await assertFails(setDoc(doc(anon(), 'widgetState', CODE), good('ana')))
  })

  it('no puede crear a nombre de otra persona', async () => {
    await assertFails(setDoc(doc(beto(), 'widgetState', CODE), good('ana')))
  })

  it('otra persona no pisa un estado ajeno', async () => {
    await setDoc(doc(ana(), 'widgetState', CODE), good('ana'))
    await assertFails(setDoc(doc(beto(), 'widgetState', CODE), good('beto')))
  })

  it('rechaza código con forma incorrecta', async () => {
    await assertFails(setDoc(doc(ana(), 'widgetState', 'corto'), good('ana')))
    await assertFails(setDoc(doc(ana(), 'widgetState', 'A'.repeat(32)), good('ana')))
  })

  it('rechaza campos de más (nada de montos) y datos malos', async () => {
    await assertFails(setDoc(doc(ana(), 'widgetState', CODE), { ...good('ana'), balance: 1000 }))
    await assertFails(setDoc(doc(ana(), 'widgetState', CODE), { ...good('ana'), streak: -1 }))
    await assertFails(setDoc(doc(ana(), 'widgetState', CODE), { ...good('ana'), streak: 10000 }))
    await assertFails(setDoc(doc(ana(), 'widgetState', CODE), { ...good('ana'), loggedToday: 'si' }))
    await assertFails(setDoc(doc(ana(), 'widgetState', CODE), { ...good('ana'), day: '2/11/2026' }))
  })

  it('se lee con el código, aun sin sesión, pero no hay listado', async () => {
    await setDoc(doc(ana(), 'widgetState', CODE), good('ana'))
    await assertSucceeds(getDoc(doc(anon(), 'widgetState', CODE)))
    await assertFails(getDocs(collection(anon(), 'widgetState')))
    await assertFails(getDocs(collection(ana(), 'widgetState')))
  })

  it('solo la dueña borra', async () => {
    await setDoc(doc(ana(), 'widgetState', OTHER), good('ana'))
    await assertFails(deleteDoc(doc(beto(), 'widgetState', OTHER)))
    await assertFails(deleteDoc(doc(anon(), 'widgetState', OTHER)))
    await assertSucceeds(deleteDoc(doc(ana(), 'widgetState', OTHER)))
  })
})
