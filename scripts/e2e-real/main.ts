/**
 * `npm run e2e:real [-- <args de playwright>]`: e2e contra el backend real, sin simular la API.
 * Crea y siembra la base e2e del runner, levanta backend y front, corre Playwright y baja todo.
 * Variables: ver docs/e2e-real.md.
 */
import type { ChildProcess } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { prepareBackend, startBackend } from './backend.ts'
import { backendEnv, readConfig } from './config.ts'
import { startFrontend } from './frontend.ts'
import { log, runInherit, stopService } from './processes.ts'

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const services: ChildProcess[] = []
const PEDIDOS_POR_MINUTO = 600

function teardown(): void {
  for (const service of services.splice(0).reverse()) stopService(service)
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP'] as const) {
  process.on(signal, () => {
    teardown()
    process.exit(130)
  })
}

async function main(): Promise<number> {
  const config = await readConfig(frontendDir)
  mkdirSync(config.logsDir, { recursive: true })
  log(`Runner "${config.suffix}" — base ${config.database} — backend ${config.backendDir}`)
  if (config.passwordWasGenerated) log('E2E_PASSWORD no vino: se generó una para esta corrida')

  if (config.imagickDir === null) {
    log('E2E_IMAGICK_DIR no vino: las pruebas que suben fotos no se corren')
  }
  // Varias historias seguidas de un mismo usuario pasan los 120 pedidos por minuto del limitador
  // 'api'. Lo que se prueba acá no es el limitador (lo prueba el backend): alto, pero con tope.
  process.env.API_RATE_LIMIT_PER_MINUTE ??= String(PEDIDOS_POR_MINUTO)
  log(`Limitador 'api' en ${process.env.API_RATE_LIMIT_PER_MINUTE} pedidos por minuto por usuario`)

  prepareBackend(config)
  services.push(await startBackend(config))
  services.push(await startFrontend(config, frontendDir))

  const playwright = resolve(frontendDir, 'node_modules/@playwright/test/cli.js')
  return runInherit(
    process.execPath,
    [playwright, 'test', '--config', 'playwright.real.config.ts', ...process.argv.slice(2)],
    {
      cwd: frontendDir,
      env: {
        ...process.env,
        E2E_REAL_BASE_URL: config.appUrl,
        E2E_PASSWORD: config.password,
        E2E_REAL_LARAVEL_LOG: resolve(config.storageDir, 'logs', 'laravel.log'),
        // Para las pruebas que corren una tarea programada del backend, sobre la misma base.
        E2E_REAL_BACKEND_DIR: config.backendDir,
        E2E_REAL_BACKEND_ENV: JSON.stringify(
          Object.fromEntries(
            Object.entries(backendEnv(config)).filter(
              ([clave, valor]) => process.env[clave] !== valor,
            ),
          ),
        ),
        E2E_REAL_OUTPUT_DIR: resolve(config.workDir, 'test-results'),
      },
    },
  )
}

let exitCode = 1
try {
  exitCode = await main()
} catch (error) {
  process.stderr.write(`[e2e:real] ${error instanceof Error ? error.message : String(error)}\n`)
} finally {
  teardown()
}
process.exit(exitCode)
