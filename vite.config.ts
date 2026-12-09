import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// La app se publica en https://celsoelorz.github.io/golf-tracker-app/
// Si el repositorio de GitHub tiene otro nombre, cambia esta ruta.
const BASE = '/golf-tracker-app/'

const THEME_COLOR = '#14532d'

// https://vite.dev/config/
export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Al publicar una versión nueva, el service worker se actualiza solo.
      // Los datos viven en localStorage, así que una recarga no pierde nada.
      registerType: 'autoUpdate',
      // Los iconos ya entran en el precache por globPatterns.
      includeManifestIcons: false,
      manifest: {
        id: BASE,
        name: 'Machogolf',
        short_name: 'Machogolf',
        description: 'Tarjetas y estadísticas de golf hoyo a hoyo, sin conexión.',
        lang: 'es',
        dir: 'ltr',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: THEME_COLOR,
        background_color: '#ffffff',
        categories: ['sports', 'utilities'],
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precachea todo el build: la app abre y funciona sin cobertura.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        // Los iconos grandes de Android solo se usan al instalar (con conexión).
        globIgnores: ['**/pwa-512x512.png', '**/maskable-icon-512x512.png'],
        navigateFallback: `${BASE}index.html`,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
