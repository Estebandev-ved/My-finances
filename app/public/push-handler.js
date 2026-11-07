/* Avisos push de Myfinance. El service worker de la app lo carga con importScripts. */

self.addEventListener('push', (event) => {
  let d = {}
  try {
    d = event.data ? event.data.json() : {}
  } catch {
    d = { body: event.data ? event.data.text() : '' }
  }
  // Los navegadores exigen mostrar siempre una notificación cuando llega un push
  event.waitUntil(
    self.registration.showNotification(d.title || 'Myfinance', {
      body: d.body || '',
      icon: '/pwa-192.png',
      badge: '/pwa-192.png',
      tag: d.tag || 'myfinance',
      data: { url: d.url || '/' },
    }),
  )
})

/* Compartir con Myfinance desde otra app (Nequi, el banco, la galería). El manifiesto manda el envío por POST a
   /compartir; aquí se guarda la imagen y el texto en una caché temporal y se abre "Registrar movimiento". */
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'POST' || url.pathname !== '/compartir') return
  event.respondWith(
    (async () => {
      try {
        const form = await event.request.formData()
        await caches.delete('myfinance-share')
        const cache = await caches.open('myfinance-share')
        const file = form.get('recibo')
        if (file && typeof file !== 'string' && file.size) {
          await cache.put('/__shared/recibo', new Response(file, { headers: { 'Content-Type': file.type || 'image/jpeg' } }))
        }
        const text = [form.get('title'), form.get('text')].filter((v) => typeof v === 'string' && v).join(' ')
        if (text) await cache.put('/__shared/texto', new Response(text))
      } catch {
        /* si algo falla igual se abre la pantalla de registro */
      }
      return Response.redirect('/nuevo?compartido=1', 303)
    })(),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data && event.notification.data.url) || '/'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      for (const w of windows) {
        if ('focus' in w) return w.focus()
      }
      return self.clients.openWindow(url)
    }),
  )
})
