import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { z } from 'zod'

/**
 * Corre algo del backend del runner, sobre su misma base: una tarea programada (`artisan`) o un
 * script de datos de prueba de `scripts/e2e-real`. Devuelve lo que imprimió; si falla, corta.
 */
export function enElBackend(...args: string[]): string {
  const carpeta = process.env.E2E_REAL_BACKEND_DIR
  const crudo = process.env.E2E_REAL_BACKEND_ENV
  if (carpeta === undefined || crudo === undefined) {
    throw new Error('Faltan E2E_REAL_BACKEND_DIR y E2E_REAL_BACKEND_ENV: los pasa e2e:real.')
  }
  const entorno = z.record(z.string(), z.string()).parse(JSON.parse(crudo))
  const { status, stdout, stderr } = spawnSync('php', args, {
    cwd: carpeta,
    env: { ...process.env, ...entorno },
    encoding: 'utf8',
    windowsHide: true,
  })
  if (status !== 0) throw new Error(`php ${args.join(' ')} falló: ${stderr || stdout}`)
  return stdout
}

/** Un script de datos de prueba, con la ruta desde el front. */
export const datoDePrueba = (script: string, ...args: string[]): string =>
  enElBackend(resolve(import.meta.dirname, '..', '..', 'scripts', 'e2e-real', script), ...args)
