import { beforeEach, describe, expect, it } from 'vitest'

describe('apkUpdate', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    ;(globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    }
  })

  it('compara versiones numéricamente', async () => {
    const { compareVersions } = await import('../apkUpdate')
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0)
    expect(compareVersions('1.2.0', '1.2.0')).toBe(0)
    expect(compareVersions('1.1.9', '1.2.0')).toBeLessThan(0)
  })

  it('recuerda la versión que trae ?apk= y rechaza valores raros', async () => {
    const { installedApkVersion } = await import('../apkUpdate')
    expect(installedApkVersion('')).toBeNull()
    expect(installedApkVersion('?apk=1.3.0')).toBe('1.3.0')
    expect(installedApkVersion('')).toBe('1.3.0')
    expect(installedApkVersion('?apk=<script>')).toBe('1.3.0')
  })
})
