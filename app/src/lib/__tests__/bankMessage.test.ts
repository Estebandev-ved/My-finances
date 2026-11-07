import { describe, expect, it } from 'vitest'
import { parseBankMessage } from '../bankMessage'

describe('parseBankMessage', () => {
  it('compra con tarjeta', () => {
    expect(parseBankMessage('Bancolombia: Compraste $45.000 en EXITO con tu T.Cred *1234 el 12/10')).toMatchObject({ type: 'expense', amount: 45_000, merchant: 'EXITO', bank: 'bancolombia' })
  })

  it('plata recibida', () => {
    expect(parseBankMessage('Nequi: recibiste $120.000 de Ana Gómez.')).toMatchObject({ type: 'income', amount: 120_000, merchant: 'Ana Gómez', bank: 'nequi' })
  })

  it('comprobante de envío de Nequi (texto leído de una captura)', () => {
    const r = parseBankMessage('Nequi Envío realizado ¿Cuánto? $ 50.000 ¿Para quién? JUAN PEREZ ¿De dónde salió? Disponible Fecha 12 de octubre de 2026 Referencia M1234')
    expect(r).toMatchObject({ type: 'expense', amount: 50_000, merchant: 'JUAN PEREZ', bank: 'nequi' })
  })

  it('texto tal como lo devuelve la lectura de una captura (con saltos de línea)', () => {
    const ocr = 'nequi\n\nEnvío realizado\n¿Cuánto?\n\n$ 50.000\n\n¿Para quién?\n\nJUAN PEREZ\n¿De dónde salió?\nDisponible\n\nFecha\n\n12 de octubre de 2026, 3:41 p. m.\nReferencia\n\nM1234567\n'
    expect(parseBankMessage(ocr)).toMatchObject({ type: 'expense', amount: 50_000, merchant: 'JUAN PEREZ', bank: 'nequi' })
  })

  it('comprobante de transferencia con etiquetas', () => {
    const r = parseBankMessage('Bancolombia Transferencia exitosa Valor transferido: $1.250.000 Nombre del beneficiario: MARIA LOPEZ Producto destino Ahorros Fecha 03/10/2026')
    expect(r).toMatchObject({ type: 'expense', amount: 1_250_000, merchant: 'MARIA LOPEZ' })
  })

  it('valor sin signo de pesos', () => {
    expect(parseBankMessage('Daviplata Pago exitoso Valor: 30.000 Comercio: TIENDA')?.amount).toBe(30_000)
  })

  it('sin monto no inventa nada', () => {
    expect(parseBankMessage('Hola, ¿cómo vas?')).toBeNull()
    expect(parseBankMessage('')).toBeNull()
  })
})
