const PREF_KEY = 'myfinance:geo'

export const geoPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) === '1'
  } catch {
    return false
  }
}

export const setGeoPref = (on: boolean) => {
  try {
    localStorage.setItem(PREF_KEY, on ? '1' : '0')
  } catch {
    /* sin almacenamiento */
  }
}

export interface Place {
  lat: number
  lng: number
  acc?: number
  name?: string
}

/** Pide la ubicación actual; devuelve null si la persona la niega o tarda demasiado. */
export function getPlace(timeoutMs = 7000): Promise<Place | null> {
  if (!('geolocation' in navigator)) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5), acc: Math.round(p.coords.accuracy) }),
      () => resolve(null),
      { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 60_000 },
    )
  })
}

export const mapsUrl = (p: Place) => `https://www.google.com/maps?q=${p.lat},${p.lng}`

/** Nombre aproximado del lugar (OpenStreetMap Nominatim). Solo se llama cuando la persona lo pide. */
export async function placeName(p: Place): Promise<string | null> {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=es&lat=${p.lat}&lon=${p.lng}`)
    if (!r.ok) return null
    const d = (await r.json()) as { name?: string; display_name?: string; address?: { road?: string; neighbourhood?: string; suburb?: string; city?: string; town?: string } }
    const a = d.address
    const parts = [d.name, a?.road, a?.neighbourhood ?? a?.suburb, a?.city ?? a?.town].filter(Boolean)
    return parts.length ? parts.slice(0, 3).join(', ') : (d.display_name?.split(',').slice(0, 3).join(',') ?? null)
  } catch {
    return null
  }
}
