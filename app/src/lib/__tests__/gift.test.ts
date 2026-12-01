import { beforeEach, describe, expect, it } from 'vitest'
import { captureGiftToken, cleanGift, clearGiftToken, GIFT_MAX_COINS, readGiftToken } from '../gift'

const store = new Map<string, string>()
let href = ''
beforeEach(() => {
  store.clear()
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
  href = 'https://myfinance-gr23.web.app/?regalo=AbCdEf0123456789_-xyz'
  ;(globalThis as { window?: unknown }).window = {
    get location() {
      return { href }
    },
    history: { replaceState: (_s: unknown, _t: string, u: string) => void (href = `https://myfinance-gr23.web.app${u}`) },
  }
})

describe('regalo del correo', () => {
  it('guarda el código del enlace y lo quita de la barra de direcciones', () => {
    captureGiftToken()
    expect(readGiftToken()).toBe('AbCdEf0123456789_-xyz')
    expect(href).toBe('https://myfinance-gr23.web.app/')
  })
  it('ignora códigos con forma rara', () => {
    href = 'https://myfinance-gr23.web.app/?regalo=<script>alert(1)</script>'
    captureGiftToken()
    expect(readGiftToken()).toBeNull()
    href = 'https://myfinance-gr23.web.app/?regalo=corto'
    captureGiftToken()
    expect(readGiftToken()).toBeNull()
  })
  it('sin ?regalo no toca nada', () => {
    href = 'https://myfinance-gr23.web.app/mas?x=1'
    captureGiftToken()
    expect(readGiftToken()).toBeNull()
    expect(href).toBe('https://myfinance-gr23.web.app/mas?x=1')
  })
  it('se puede borrar', () => {
    captureGiftToken()
    clearGiftToken()
    expect(readGiftToken()).toBeNull()
  })
  it('limpia lo que llega de la nube', () => {
    expect(cleanGift({ kind: 'lifetime', coins: 200, streak: 21, status: 'sent' })).toEqual({ kind: 'lifetime', coins: 200, streak: 21, status: 'sent' })
    expect(cleanGift({ kind: 'lifetime', coins: 9_999_999, streak: 3.7, status: 'claimed' })).toEqual({ kind: 'lifetime', coins: GIFT_MAX_COINS, streak: 3, status: 'claimed' })
    expect(cleanGift({ kind: 'lifetime', coins: -5, streak: -1, status: 'sent' })).toEqual({ kind: 'lifetime', coins: 0, streak: 0, status: 'sent' })
    expect(cleanGift({ kind: 'otro', coins: 10, status: 'sent' })).toBeNull()
    expect(cleanGift({ kind: 'lifetime', status: 'hackeado' })).toBeNull()
    expect(cleanGift(null)).toBeNull()
    expect(cleanGift('x')).toBeNull()
  })
})
