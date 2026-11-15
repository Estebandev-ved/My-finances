import { describe, expect, it } from 'vitest'
import { adminKey, validAdminEmail } from '../adminEmail'

describe('administradores por correo', () => {
  it('la clave es el correo en minúsculas y sin espacios', () => {
    expect(adminKey('  Sofia@Mail.COM ')).toBe('sofia@mail.com')
  })

  it('valida la forma del correo', () => {
    expect(validAdminEmail('sofia@mail.com')).toBe(true)
    expect(validAdminEmail(' Sofia@Mail.com ')).toBe(true)
    expect(validAdminEmail('sofia')).toBe(false)
    expect(validAdminEmail('sofia@mail')).toBe(false)
    expect(validAdminEmail('so fia@mail.com')).toBe(false)
  })
})
