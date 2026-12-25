import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const pwa = VitePWA({
  registerType: 'autoUpdate',
  manifest: {
    name: 'Gymtrack',
    short_name: 'Gymtrack',
    description: 'Personal workout tracker',
    start_url: '/',
    display: 'standalone',
    background_color: '#faf8f5',
    theme_color: '#faf8f5',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      // The artwork stays inside the area Android keeps when it crops icons to a shape.
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    navigateFallbackDenylist: [/^\/exercises\//],
    // There are far too many exercise files to save up front, so each is kept once it is used.
    runtimeCaching: [
      {
        urlPattern: ({ sameOrigin, url }) => sameOrigin && url.pathname.startsWith('/exercises/'),
        handler: 'CacheFirst',
        options: {
          cacheName: 'exercises',
          cacheableResponse: { statuses: [200] },
          // The same file is asked for by scripts and by images, which send different headers.
          matchOptions: { ignoreVary: true },
          expiration: { maxEntries: 800, purgeOnQuotaError: true },
        },
      },
    ],
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare(), pwa],
})
