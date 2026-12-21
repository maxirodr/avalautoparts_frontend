import { defineConfig, devices } from '@playwright/test'

/**
 * E2E contra el backend real (sin `page.route`). No se corre suelto: lo lanza
 * `npm run e2e:real` (scripts/e2e-real/main.ts), que levanta la base, el backend y el front
 * del runner y pasa la URL en E2E_REAL_BASE_URL.
 */
const baseURL = process.env.E2E_REAL_BASE_URL
if (baseURL === undefined || baseURL === '') {
  throw new Error('Falta E2E_REAL_BASE_URL: corré `npm run e2e:real`, no `playwright test` suelto.')
}
const isCI = process.env.CI !== undefined

export default defineConfig({
  testDir: './e2e-real',
  outputDir: process.env.E2E_REAL_OUTPUT_DIR ?? 'test-results/e2e-real',
  // Un solo backend por runner (php -S atiende de a una request en Windows): en serie.
  workers: 1,
  fullyParallel: false,
  forbidOnly: isCI,
  retries: 0,
  // El backend atiende de a una request y la máquina es compartida (hasta 4 runners a la vez):
  // los 5 s por defecto daban rojos por lentitud, no por errores.
  timeout: 180_000,
  expect: { timeout: 20_000 },
  reporter: 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-AR',
  },
  projects: [{ name: 'escritorio', use: { ...devices['Desktop Chrome'] } }],
})
