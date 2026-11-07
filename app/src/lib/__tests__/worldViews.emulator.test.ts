/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/**
 * Prueba las reglas de "mi mundo visible para amigos" (worldViews) contra el emulador de Firestore.
 * Solo corre si el emulador está activo:  npm run test:emulator
 */
const host = process.env.FIRESTORE_EMULATOR_HOST
const view = (over: Record<string, unknown> = {}) => ({ name: 'Ana', stage: 4, streak: 12, level: 6, items: ['garden', 'fruit'], roof: '#258374', at: Date.now(), ...over })
const visit = (over: Record<string, unknown> = {}) => ({ name: 'Beto', kind: 'flor', at: Date.now(), ...over })

describe.skipIf(!host)('worldViews (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-worldviews-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    // Ana, Beto y Cami son miembras; Zoe no
    await env.withSecurityRulesDisabled(async (ctx) => {
      for (const u of ['ana', 'beto', 'cami']) await setDoc(doc(ctx.firestore(), 'members', u), { name: u })
    })
  })

  const as = (uid: string) => env.authenticatedContext(uid).firestore()
  const anon = () => env.unauthenticatedContext().firestore()

  it('la dueña publica y actualiza su mundo', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), 'worldViews', 'ana'), view()))
    await assertSucceeds(setDoc(doc(as('ana'), 'worldViews', 'ana'), view({ streak: 13 })))
  })

  it('nadie publica en el mundo de otra persona', async () => {
    await assertFails(setDoc(doc(as('beto'), 'worldViews', 'ana'), view()))
    await assertFails(setDoc(doc(anon(), 'worldViews', 'ana'), view()))
  })

  it('rechaza campos de más (nada de montos) y datos fuera de rango', async () => {
    const d = doc(as('ana'), 'worldViews', 'ana')
    await assertFails(setDoc(d, view({ balance: 5_000_000 })))
    await assertFails(setDoc(d, view({ stage: 8 })))
    await assertFails(setDoc(d, view({ streak: -1 })))
    await assertFails(setDoc(d, view({ level: 100 })))
    await assertFails(setDoc(d, view({ items: Array.from({ length: 21 }, (_, i) => `x${i}`) })))
    await assertFails(setDoc(d, view({ name: 'x'.repeat(41) })))
    await assertFails(setDoc(d, view({ roof: 'rojo-muy-largo' })))
  })

  it('las miembras lo abren por su uid; quien no es miembra o no tiene sesión, no', async () => {
    await setDoc(doc(as('ana'), 'worldViews', 'ana'), view())
    await assertSucceeds(getDoc(doc(as('beto'), 'worldViews', 'ana')))
    await assertFails(getDoc(doc(as('zoe'), 'worldViews', 'ana')))
    await assertFails(getDoc(doc(anon(), 'worldViews', 'ana')))
  })

  it('no hay listado de mundos', async () => {
    await setDoc(doc(as('ana'), 'worldViews', 'ana'), view())
    await assertFails(getDocs(collection(as('beto'), 'worldViews')))
    await assertFails(getDocs(collection(as('ana'), 'worldViews')))
  })

  it('apagarlo lo borra: solo la dueña', async () => {
    await setDoc(doc(as('ana'), 'worldViews', 'ana'), view())
    await assertFails(deleteDoc(doc(as('beto'), 'worldViews', 'ana')))
    await assertSucceeds(deleteDoc(doc(as('ana'), 'worldViews', 'ana')))
  })

  describe('visitas', () => {
    beforeEach(async () => {
      await setDoc(doc(as('ana'), 'worldViews', 'ana'), view())
    })

    it('un visitante deja una y la puede cambiar', async () => {
      await assertSucceeds(setDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto'), visit()))
      await assertSucceeds(setDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto'), visit({ kind: 'estrella' })))
    })

    it('no se deja visita a nombre de otra persona ni en el propio mundo', async () => {
      await assertFails(setDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'cami'), visit()))
      await assertFails(setDoc(doc(as('ana'), 'worldViews', 'ana', 'visits', 'ana'), visit({ name: 'Ana' })))
    })

    it('solo flor, estrella o saludo, sin campos de más', async () => {
      const d = doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto')
      await assertFails(setDoc(d, visit({ kind: 'moneda' })))
      await assertFails(setDoc(d, visit({ coins: 100 })))
      await assertFails(setDoc(d, visit({ name: 'x'.repeat(41) })))
    })

    it('no se puede visitar un mundo que no se comparte', async () => {
      await assertFails(setDoc(doc(as('beto'), 'worldViews', 'cami', 'visits', 'beto'), visit()))
    })

    it('las visitas las ve la dueña y quien la dejó; nadie más', async () => {
      await setDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto'), visit())
      await assertSucceeds(getDocs(collection(as('ana'), 'worldViews', 'ana', 'visits')))
      await assertSucceeds(getDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto')))
      await assertFails(getDocs(collection(as('cami'), 'worldViews', 'ana', 'visits')))
    })

    it('la dueña y el visitante pueden quitarla; otra persona no', async () => {
      await setDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto'), visit())
      await assertFails(deleteDoc(doc(as('cami'), 'worldViews', 'ana', 'visits', 'beto')))
      await assertSucceeds(deleteDoc(doc(as('ana'), 'worldViews', 'ana', 'visits', 'beto')))
      await setDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto'), visit())
      await assertSucceeds(deleteDoc(doc(as('beto'), 'worldViews', 'ana', 'visits', 'beto')))
    })
  })
})
