import { describe, expect, it } from 'vitest'
import { cleanErrorMessage } from '../errorLog'

describe('registro de errores sin datos personales', () => {
  it('quita correos y números largos', () => {
    expect(cleanErrorMessage('Fallo con ana@mail.com cuenta 123456789')).toBe('Fallo con <correo> cuenta #')
  })

  it('deja los números cortos (líneas de código) y recorta lo largo', () => {
    expect(cleanErrorMessage('Error en main.js:42')).toBe('Error en main.js:42')
    expect(cleanErrorMessage('x'.repeat(500))).toHaveLength(240)
  })

  it('junta espacios y saltos de línea', () => {
    expect(cleanErrorMessage('a\n\n  b   c')).toBe('a b c')
  })
})
