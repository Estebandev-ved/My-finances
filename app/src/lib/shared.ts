/**
 * Lo que otra app (Nequi, el banco, la galería) comparte con Myfinance. El service worker (public/push-handler.js)
 * recibe el envío y lo deja en una caché temporal; aquí se recoge una sola vez.
 */
const CACHE = 'myfinance-share'

export interface Shared {
  file?: File
  text?: string
}

export async function takeShared(): Promise<Shared> {
  try {
    if (!('caches' in window)) return {}
    const cache = await caches.open(CACHE)
    const [img, txt] = await Promise.all([cache.match('/__shared/recibo'), cache.match('/__shared/texto')])
    const out: Shared = {}
    if (img) {
      const blob = await img.blob()
      out.file = new File([blob], 'recibo', { type: blob.type || 'image/jpeg' })
    }
    if (txt) out.text = await txt.text()
    await caches.delete(CACHE)
    return out
  } catch {
    return {}
  }
}
