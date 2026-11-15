/// <reference types="node" />
// @vitest-environment node
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore'
import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

/** Reglas de `admins` contra el emulador. Solo corre si el emulador está activo:  npm run test:emulator */
const host = process.env.FIRESTORE_EMULATOR_HOST

describe.skipIf(!host)('administradores por correo (emulador de Firestore)', () => {
  let env: RulesTestEnvironment

  beforeAll(async () => {
    const [h, p] = host!.split(':')
    env = await initializeTestEnvironment({ projectId: 'myfinance-admins-test', firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: h, port: Number(p) } })
  })
  afterAll(async () => {
    await env?.cleanup()
  })
  beforeEach(async () => {
    await env.clearFirestore()
    await env.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), 'admins', 'sofia@mail.com'), { email: 'sofia@mail.com', addedBy: 'grubiano23@gmail.com' })
      await setDoc(doc(ctx.firestore(), 'invites', 'ABCD1234'), { createdBy: 'x', usedBy: null })
    })
  })

  const owner = () => env.authenticatedContext('owner', { email: 'grubiano23@gmail.com', email_verified: true }).firestore()
  const sofia = () => env.authenticatedContext('sofia', { email: 'Sofia@Mail.com', email_verified: true }).firestore()
  const sofiaUnverified = () => env.authenticatedContext('sofia', { email: 'sofia@mail.com', email_verified: false }).firestore()
  const pedro = () => env.authenticatedContext('pedro', { email: 'pedro@mail.com', email_verified: true }).firestore()

  it('el dueño añade y quita administradores', async () => {
    await assertSucceeds(setDoc(doc(owner(), 'admins', 'pedro@mail.com'), { email: 'pedro@mail.com', addedBy: 'grubiano23@gmail.com' }))
    await assertSucceeds(deleteDoc(doc(owner(), 'admins', 'pedro@mail.com')))
  })

  it('un administrador nombrado NO puede nombrar a otros ni quitar a nadie', async () => {
    await assertFails(setDoc(doc(sofia(), 'admins', 'pedro@mail.com'), { email: 'pedro@mail.com', addedBy: 'sofia@mail.com' }))
    await assertFails(deleteDoc(doc(sofia(), 'admins', 'sofia@mail.com')))
  })

  it('el documento exige correo en minúsculas y solo los campos esperados', async () => {
    await assertFails(setDoc(doc(owner(), 'admins', 'Pedro@Mail.com'), { email: 'Pedro@Mail.com', addedBy: 'x' }))
    await assertFails(setDoc(doc(owner(), 'admins', 'pedro@mail.com'), { email: 'pedro@mail.com', addedBy: 'x', extra: 1 }))
    await assertFails(setDoc(doc(owner(), 'admins', 'pedro@mail.com'), { email: 'otro@mail.com', addedBy: 'x' }))
  })

  it('cada quien solo ve su propio permiso', async () => {
    await assertSucceeds(getDoc(doc(sofia(), 'admins', 'sofia@mail.com')))
    await assertFails(getDoc(doc(pedro(), 'admins', 'sofia@mail.com')))
  })

  it('quien fue nombrado actúa como admin (con el correo verificado); los demás no', async () => {
    await assertSucceeds(getDoc(doc(sofia(), 'invites', 'ABCD1234')))
    await assertFails(setDoc(doc(pedro(), 'invites', 'NUEVO123'), { createdBy: 'pedro', usedBy: null }))
    await assertSucceeds(setDoc(doc(sofia(), 'invites', 'NUEVO123'), { createdBy: 'sofia', usedBy: null }))
    await assertFails(setDoc(doc(sofiaUnverified(), 'invites', 'OTRO1234'), { createdBy: 'sofia', usedBy: null }))
  })
})
