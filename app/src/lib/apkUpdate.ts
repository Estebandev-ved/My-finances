import { doc, getDoc } from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { fs } from './firebase'
import { viaApk } from './platform'

const KEY = 'myfinance:apk-version'
const LAST_CHECK = 'myfinance:apk-check'
const DISMISSED = 'myfinance:apk-dismissed'
const DAY = 86_400_000

/** Compara versiones tipo 1.2.10. Devuelve >0 si a es más nueva que b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0)
    if (d !== 0) return d
  }
  return 0
}

const VERSION = /^\d{1,3}\.\d{1,3}\.\d{1,3}$/

/** Versión del APK instalado: el APK abre la app con ?apk=VERSIÓN y aquí se recuerda. null si no se usa el APK. */
export function installedApkVersion(search = typeof location === 'undefined' ? '' : location.search): string | null {
  try {
    const v = new URLSearchParams(search).get('apk')
    if (v && VERSION.test(v)) localStorage.setItem(KEY, v)
    const saved = localStorage.getItem(KEY)
    return saved && VERSION.test(saved) ? saved : null
  } catch {
    return null
  }
}

// El parámetro solo existe al abrir: se anota de una vez
installedApkVersion()

/** Si hay un APK más nuevo que el instalado (consulta como máximo una vez al día), devuelve su versión. */
export function useNewerApk(): { latest: string; dismiss: () => void } | null {
  const [latest, setLatest] = useState<string | null>(null)

  useEffect(() => {
    const mine = installedApkVersion()
    if (!mine || !viaApk()) return
    let cancelled = false
    void (async () => {
      try {
        const last = Number(localStorage.getItem(LAST_CHECK) ?? 0)
        let published = localStorage.getItem('myfinance:apk-latest')
        if (!published || Date.now() - last > DAY) {
          const snap = await getDoc(doc(fs, 'siteApk', 'current'))
          published = snap.exists() ? String(snap.data().version ?? '') : ''
          localStorage.setItem(LAST_CHECK, String(Date.now()))
          localStorage.setItem('myfinance:apk-latest', published)
        }
        if (cancelled || !VERSION.test(published) || compareVersions(published, mine) <= 0) return
        if (localStorage.getItem(DISMISSED) === published) return
        setLatest(published)
      } catch {
        /* sin internet: no se avisa */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  if (!latest) return null
  return {
    latest,
    dismiss: () => {
      try {
        localStorage.setItem(DISMISSED, latest)
      } catch {
        /* sin almacenamiento */
      }
      setLatest(null)
    },
  }
}
