import { describe, expect, it } from 'vitest'
import { widgetLinkUrl, widgetPayload } from '../widgetLink'

describe('widgetPayload', () => {
  it('manda solo racha, si anotó hoy y el día de Bogotá', () => {
    // 2026-11-02 03:00 UTC = 2026-11-01 22:00 en Bogotá
    const p = widgetPayload({ streak: 12, loggedToday: true }, Date.UTC(2026, 10, 2, 3, 0))
    expect(p).toEqual({ streak: 12, loggedToday: true, day: '2026-11-01' })
  })

  it('acota la racha a un entero válido', () => {
    expect(widgetPayload({ streak: -3, loggedToday: false }, 0).streak).toBe(0)
    expect(widgetPayload({ streak: 4.9, loggedToday: false }, 0).streak).toBe(4)
    expect(widgetPayload({ streak: 99999, loggedToday: false }, 0).streak).toBe(9999)
  })
})

describe('widgetLinkUrl', () => {
  it('abre la actividad de vinculación del APK', () => {
    const url = widgetLinkUrl('a'.repeat(32))
    expect(url).toBe(`intent://link?code=${'a'.repeat(32)}#Intent;scheme=myfinance;package=app.myfinance.twa;end`)
  })

  it('pide fijar el estilo elegido en la pantalla de inicio', () => {
    expect(widgetLinkUrl('b'.repeat(32), 'small')).toContain(`code=${'b'.repeat(32)}&pin=small#Intent`)
  })
})
