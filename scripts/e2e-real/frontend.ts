import type { ChildProcess } from 'node:child_process'
import { resolve } from 'node:path'
import type { RunnerConfig } from './config.ts'
import { log, runToEnd, startService, waitForUrl } from './processes.ts'

function frontendEnv(config: RunnerConfig): NodeJS.ProcessEnv {
  return {
    ...process.env,
    // Vacío = mismo origen: el proxy de `vite preview` lleva /api y /sanctum al backend del runner,
    // así la cookie de sesión de Sanctum es del host del front y no hace falta CORS.
    VITE_API_BASE_URL: '',
    VITE_DEV_BACKEND_URL: `http://127.0.0.1:${config.backendPort}`,
  }
}

/** Build propio del runner (su base path, su carpeta) y `vite preview` con proxy al backend. */
export async function startFrontend(
  config: RunnerConfig,
  frontendDir: string,
): Promise<ChildProcess> {
  const vite = resolve(frontendDir, 'node_modules/vite/bin/vite.js')
  const env = frontendEnv(config)
  // Cada runner tiene su carpeta de build: el candado de Vite (uno por proyecto) no aplica.
  const common = ['--base', config.basePath, '--outDir', config.distDir, '--bypass-lock']

  log(`Build del front (base ${config.basePath})`)
  runToEnd(process.execPath, [vite, 'build', ...common, '--emptyOutDir', '--logLevel', 'warn'], {
    cwd: frontendDir,
    env,
  })

  const logFile = resolve(config.logsDir, 'frontend.log')
  const child = startService(
    process.execPath,
    [
      vite,
      'preview',
      ...common,
      '--host',
      '127.0.0.1',
      '--port',
      String(config.frontPort),
      '--strictPort',
    ],
    { cwd: frontendDir, env, logFile },
  )
  log(`Front en ${config.appUrl} (log: ${logFile})`)
  await waitForUrl(`http://127.0.0.1:${config.frontPort}${config.basePath}`, child, {
    timeoutMs: 60_000,
    logFile,
  })
  return child
}
