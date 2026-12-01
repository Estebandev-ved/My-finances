/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/** Reglas del sello de por vida (`gifts`, `giftTokens`) contra el emulador. Solo corre con el emulador activo:  npm run test:emulator */
const host = process.env.FIRESTORE_EMULATOR_HOST
const TOKEN = 'Tok3n-Del-Correo_12345'

describe.skipIf(!host)('sello de por vida (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-gifts-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore()
      for (const uid of ['ana', 'beto']) await setDoc(doc(db, 'members', uid), { at: 1 })
      await setDoc(doc(db, 'gifts', 'ana'), { kind: 'lifetime', coins: 200, streak: 21, status: 'sent' })
      await setDoc(doc(db, 'giftTokens', 'ana'), { token: TOKEN })
      await setDoc(doc(db, 'gifts', 'beto'), { kind: 'lifetime', coins: 100, streak: 10, status: 'sent' })
      await setDoc(doc(db, 'giftTokens', 'beto'), { token: 'otro-codigo-de-beto-123' })
    })
  })

  const ana = () => env.authenticatedContext('ana').firestore()
  const beto = () => env.authenticatedContext('beto').firestore()
  const anon = () => env.unauthenticatedContext().firestore()
  const admin = () => env.authenticatedContext('admin', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()
  const claim = (proof: string) => ({ status: 'claimed', claimedAt: serverTimestamp(), proof })

  it('cada quien ve su regalo; el admin todos; nadie más', async () => {
    await assertSucceeds(getDoc(doc(ana(), 'gifts', 'ana')))
    await assertFails(getDoc(doc(ana(), 'gifts', 'beto')))
    await assertFails(getDoc(doc(anon(), 'gifts', 'ana')))
    await assertSucceeds(getDoc(doc(admin(), 'gifts', 'ana')))
  })

  it('los códigos no los lee ni escribe nadie desde el navegador, ni el admin', async () => {
    await assertFails(getDoc(doc(ana(), 'giftTokens', 'ana')))
    await assertFails(getDoc(doc(admin(), 'giftTokens', 'ana')))
    await assertFails(setDoc(doc(ana(), 'giftTokens', 'ana'), { token: 'x' }))
  })

  it('ninguna persona puede crearse un regalo', async () => {
    await assertFails(setDoc(doc(ana(), 'gifts', 'nuevo'), { kind: 'lifetime', coins: 500, streak: 99, status: 'sent' }))
    await assertFails(setDoc(doc(admin(), 'gifts', 'nuevo'), { kind: 'lifetime', coins: 500, streak: 99, status: 'sent' }))
  })

  it('se reclama solo con el código que viajó en el correo', async () => {
    await assertSucceeds(updateDoc(doc(ana(), 'gifts', 'ana'), claim(TOKEN)))
  })

  it('con un código equivocado, o con el de otra persona, no se reclama', async () => {
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), claim('codigo-inventado-123456')))
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), claim('otro-codigo-de-beto-123')))
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), { status: 'claimed', claimedAt: serverTimestamp() }))
  })

  it('no se puede reclamar el regalo de otra persona ni reclamar dos veces', async () => {
    await assertFails(updateDoc(doc(ana(), 'gifts', 'beto'), claim('otro-codigo-de-beto-123')))
    await assertSucceeds(updateDoc(doc(ana(), 'gifts', 'ana'), claim(TOKEN)))
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), claim(TOKEN)))
    await assertFails(updateDoc(doc(beto(), 'gifts', 'ana'), claim(TOKEN)))
  })

  it('al reclamar no se puede tocar nada más (monedas, racha, etc.)', async () => {
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), { ...claim(TOKEN), coins: 500 }))
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), { coins: 500 }))
    await assertFails(updateDoc(doc(ana(), 'gifts', 'ana'), { status: 'sent' }))
  })

  it('no se puede borrar', async () => {
    await assertFails(deleteDoc(doc(ana(), 'gifts', 'ana')))
  })
})
