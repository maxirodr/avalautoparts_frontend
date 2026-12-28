import { defineConfig, devices } from '@playwright/test'

// Otro puerto si en la misma máquina se corren los E2E de dos copias del repo: reusar el server de la
// otra probaría un build ajeno.
const PORT = Number(process.env.E2E_PORT ?? 4173)
const isCI = process.env.CI !== undefined

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  ...(isCI ? { workers: 1 } : {}),
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    locale: 'es-AR',
    // La API se simula con page.route; el service worker se prueba aparte (sin-conexion.spec).
    serviceWorkers: 'block',
  },
  projects: [
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
    // Uso en el predio: celular, con guantes y señal despareja.
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 600_000,
  },
})
