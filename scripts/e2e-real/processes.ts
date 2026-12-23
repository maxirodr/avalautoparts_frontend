import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { closeSync, openSync } from 'node:fs'

export function log(message: string): void {
  process.stdout.write(`[e2e:real] ${message}\n`)
}

interface RunOptions {
  cwd: string
  env: NodeJS.ProcessEnv
}

/** Corre un comando hasta el final; falla con su salida si no termina en 0. */
export function runToEnd(command: string, args: readonly string[], options: RunOptions): string {
  const result = spawnSync(command, args, { ...options, encoding: 'utf8', windowsHide: true })
  if (result.error !== undefined) throw result.error
  if (result.status !== 0) {
    throw new Error(
      `Falló: ${command} ${args.join(' ')} (código ${String(result.status)})\n${result.stdout}${result.stderr}`,
    )
  }
  return result.stdout
}

/** Igual que runToEnd pero con la salida a la vista (Playwright). Devuelve el código de salida. */
export function runInherit(command: string, args: readonly string[], options: RunOptions): number {
  const result = spawnSync(command, args, { ...options, stdio: 'inherit', windowsHide: true })
  if (result.error !== undefined) throw result.error
  return result.status ?? 1
}

/** Arranca un servidor en segundo plano con su salida a un archivo de log. */
export function startService(
  command: string,
  args: readonly string[],
  options: RunOptions & { logFile: string },
): ChildProcess {
  // El proceso escribe directo al archivo: el log queda completo aunque se lo baje a la fuerza.
  const out = openSync(options.logFile, 'w')
  const child = spawn(command, args, {
    cwd: options.cwd,
    env: options.env,
    windowsHide: true,
    // Fuera de Windows: grupo propio, para poder bajar también a sus hijos.
    detached: process.platform !== 'win32',
    stdio: ['ignore', out, out],
  })
  closeSync(out)
  return child
}

/** Baja el proceso y todos sus hijos. Nunca tira: se llama desde el teardown. */
export function stopService(child: ChildProcess | null): void {
  if (child?.pid === undefined || child.exitCode !== null) return
  try {
    if (process.platform === 'win32') {
      spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
    } else {
      process.kill(-child.pid, 'SIGTERM')
    }
  } catch {
    // Ya terminó: no hay nada que bajar.
  }
}

/** Espera a que la URL responda 2xx; corta si el proceso muere o se vence el plazo. */
export async function waitForUrl(
  url: string,
  child: ChildProcess,
  {
    timeoutMs,
    intentoMs = 5_000,
    logFile,
  }: { timeoutMs: number; intentoMs?: number; logFile: string },
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  let lastProblem = 'sin respuesta'
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`El proceso terminó (código ${String(child.exitCode)}). Ver ${logFile}`)
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(intentoMs) })
      if (response.ok) return
      lastProblem = `HTTP ${String(response.status)}`
    } catch (error) {
      lastProblem = error instanceof Error ? error.message : String(error)
    }
    await new Promise((done) => setTimeout(done, 500))
  }
  throw new Error(`${url} no respondió a tiempo (${lastProblem}). Ver ${logFile}`)
}
