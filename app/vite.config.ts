import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Cada compilación tiene su id: la app lo compara con /version.json para saber si hay una versión nueva
const buildId = Date.now().toString(36)

// https://vite.dev/config/
export default defineConfig({
  define: { __BUILD_ID__: JSON.stringify(buildId) },
  plugins: [
    {
      name: 'emit-version',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: buildId }) })
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['characters/*.svg', 'favicon.svg', 'apple-touch-icon.png', 'pwa-*.png'],
      workbox: {
        // Avisos push (ver public/push-handler.js)
        importScripts: ['push-handler.js'],
        // Las rutas /__/ son de Firebase (inicio de sesión con Google): el service worker NO debe
        // responderlas con la app, o el inicio de sesión se queda en un bucle.
        navigateFallbackDenylist: [/^\/__\//],
      },
      manifest: {
        name: 'Myfinance',
        short_name: 'Myfinance',
        description: 'Mis finanzas: mesada, negocios, ahorros y préstamos.',
        id: '/',
        lang: 'es',
        theme_color: '#2A5EA8',
        background_color: '#EEF3F9',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        // Android: "Compartir" un SMS del banco a Myfinance abre el movimiento ya llenado
        // Android: al mantener presionado el ícono salen estos atajos
        shortcuts: [
          { name: 'Anotar un gasto', url: '/nuevo', icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Mi semana', url: '/resumen', icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Mis logros', url: '/mas/logros', icons: [{ src: 'pwa-192.png', sizes: '192x192', type: 'image/png' }] },
        ],
        // Compartir un comprobante (imagen) o un mensaje desde Nequi, el banco o la galería: lo recibe el service worker en /compartir
        share_target: {
          action: '/compartir',
          method: 'POST',
          enctype: 'multipart/form-data',
          params: { title: 'title', text: 'text', files: [{ name: 'recibo', accept: ['image/*'] }] },
        },
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
