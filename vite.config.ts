/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.VITE_DEV_BACKEND_URL ?? 'http://localhost:8000'

  return {
    plugins: [
      react(),
      // La app abre sin señal (ADR-006 §1): el service worker guarda las pantallas, nunca la API.
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'script-defer',
        manifest: {
          name: 'Aval Autopartes',
          short_name: 'Aval',
          lang: 'es-AR',
          display: 'standalone',
          background_color: '#1e2227',
          theme_color: '#1e2227',
          icons: [
            { src: 'icono-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icono-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{html,js,css,png,svg,woff2}'],
          navigateFallbackDenylist: [/\/api\//, /\/sanctum\//],
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': { target: backendUrl, changeOrigin: false },
        '/sanctum': { target: backendUrl, changeOrigin: false },
      },
    },
    test: {
      // La máquina se comparte: con carga, los tests de pantalla pasan los 5 s por defecto.
      testTimeout: 20_000,
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
      restoreMocks: true,
    },
  }
})
