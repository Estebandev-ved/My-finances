/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/**
 * Prueba las reglas de `reviews` contra el emulador de Firestore, con las reglas reales.
 * Solo corre si el emulador está activo:  npm run test:emulator
 */
const host = process.env.FIRESTORE_EMULATOR_HOST
const good = (uid: string, extra: Record<string, unknown> = {}) => ({ uid, name: 'Ana', stars: 5, text: 'Me ayudó a ordenar mi plata', publicOk: true, status: 'pending', createdAt: new Date(), ...extra })

describe.skipIf(!host)('reviews (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-reviews-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    // Ana, Beto y Caro son miembros (entraron con invitación)
    await env.withSecurityRulesDisabled(async (ctx) => {
      for (const u of ['ana', 'beto', 'caro']) await setDoc(doc(ctx.firestore(), 'members', u), { at: 1 })
    })
  })

  const as = (uid: string) => env.authenticatedContext(uid).firestore()
  const admin = () => env.authenticatedContext('admin', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()
  const anon = () => env.unauthenticatedContext().firestore()
  const seed = (uid: string, extra: Record<string, unknown> = {}) => env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), 'reviews', uid), good(uid, extra)))

  it('un miembro crea su reseña pendiente', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana')))
  })

  it('sin sesión, o a nombre de otra persona, no se puede', async () => {
    await assertFails(setDoc(doc(anon(), 'reviews', 'ana'), good('ana')))
    await assertFails(setDoc(doc(as('beto'), 'reviews', 'ana'), good('ana')))
    await assertFails(setDoc(doc(as('beto'), 'reviews', 'beto'), good('ana')))
  })

  it('quien no es miembro no puede', async () => {
    await assertFails(setDoc(doc(as('intruso'), 'reviews', 'intruso'), good('intruso')))
  })

  it('sale sola solo con permiso y 4–5 estrellas', async () => {
    await assertSucceeds(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { status: 'approved', stars: 4 })))
    await assertFails(setDoc(doc(as('beto'), 'reviews', 'beto'), good('beto', { status: 'approved', stars: 3 })))
    await assertFails(setDoc(doc(as('beto'), 'reviews', 'beto'), good('beto', { status: 'approved', publicOk: false })))
    await assertFails(setDoc(doc(as('beto'), 'reviews', 'beto'), good('beto', { status: 'hidden' })))
  })

  it('si el admin la ocultó, la persona no puede volver a mostrarla', async () => {
    await seed('ana', { status: 'hidden' })
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { status: 'approved' })))
    await assertSucceeds(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { status: 'pending' })))
  })

  it('no entra con datos malos', async () => {
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { stars: 6 })))
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { stars: 0 })))
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { text: 'x'.repeat(301) })))
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { name: '' })))
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { publicOk: 'si' })))
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { email: 'a@b.co' })))
  })

  it('la web pública solo ve las aprobadas con permiso de publicar', async () => {
    await seed('ana', { status: 'approved' })
    await seed('beto', { status: 'pending' })
    await seed('caro', { status: 'approved', publicOk: false })
    await assertSucceeds(getDoc(doc(anon(), 'reviews', 'ana')))
    await assertFails(getDoc(doc(anon(), 'reviews', 'beto')))
    await assertFails(getDoc(doc(anon(), 'reviews', 'caro')))
    const list = await assertSucceeds(getDocs(query(collection(anon(), 'reviews'), where('status', '==', 'approved'), where('publicOk', '==', true))))
    if (list.size !== 1) throw new Error(`debía listar 1, listó ${list.size}`)
    await assertFails(getDocs(collection(anon(), 'reviews')))
  })

  it('la dueña ve la suya y nadie más la pendiente', async () => {
    await seed('beto')
    await assertSucceeds(getDoc(doc(as('beto'), 'reviews', 'beto')))
    await assertFails(getDoc(doc(as('ana'), 'reviews', 'beto')))
    await assertSucceeds(getDoc(doc(admin(), 'reviews', 'beto')))
  })

  it('editar una aprobada: con 4–5 estrellas sigue; bajando a 3 no puede quedar aprobada', async () => {
    await seed('ana', { status: 'approved', stars: 5 })
    await assertSucceeds(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { text: 'nuevo', status: 'approved', stars: 5 })))
    await assertFails(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { text: 'nuevo', status: 'approved', stars: 3 })))
    await assertSucceeds(setDoc(doc(as('ana'), 'reviews', 'ana'), good('ana', { stars: 3 })))
  })

  it('el admin aprueba u oculta, pero no cambia el texto', async () => {
    await seed('ana')
    await assertSucceeds(updateDoc(doc(admin(), 'reviews', 'ana'), { status: 'approved' }))
    await assertSucceeds(updateDoc(doc(admin(), 'reviews', 'ana'), { status: 'hidden' }))
    await assertFails(updateDoc(doc(admin(), 'reviews', 'ana'), { text: 'cambiado' }))
    await assertFails(updateDoc(doc(admin(), 'reviews', 'ana'), { status: 'otro' }))
    await assertFails(updateDoc(doc(as('beto'), 'reviews', 'ana'), { status: 'approved' }))
  })

  it('solo la dueña (o el admin) la borra', async () => {
    await seed('ana')
    await assertFails(deleteDoc(doc(as('beto'), 'reviews', 'ana')))
    await assertSucceeds(deleteDoc(doc(as('ana'), 'reviews', 'ana')))
  })
})
