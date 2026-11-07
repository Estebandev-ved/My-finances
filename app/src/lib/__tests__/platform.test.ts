import { beforeEach, describe, expect, it } from 'vitest'

describe('viaApk', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    ;(globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
  })

  it('reconoce la apertura desde el APK y la recuerda', async () => {
    const { viaApk } = await import('../platform')
    expect(viaApk('android-app://app.myfinance.twa/')).toBe(true)
    expect(viaApk('')).toBe(true)
  })

  it('no marca a quien entra desde la web', async () => {
    const { viaApk } = await import('../platform')
    expect(viaApk('https://www.google.com/')).toBe(false)
  })
})
