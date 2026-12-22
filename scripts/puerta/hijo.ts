import { spawn, type ChildProcess } from 'node:child_process'
import { closeSync, openSync } from 'node:fs'
import { resolve } from 'node:path'

interface Hijo {
  /** El script, desde scripts/. */
  script: string
  args?: string[]
  env: NodeJS.ProcessEnv
  bitacora: string
  /** Los que hay que bajar si se corta la puerta. */
  enMarcha: Set<ChildProcess>
}

/** Corre otro script de Node hasta el final, con su salida en un archivo. Devuelve el código. */
export async function correrHijo({
  script,
  args = [],
  env,
  bitacora,
  enMarcha,
}: Hijo): Promise<number> {
  const log = openSync(bitacora, 'w')
  const hijo = spawn(process.execPath, [resolve(import.meta.dirname, '..', script), ...args], {
    env: { ...process.env, ...env },
    stdio: ['ignore', log, log],
    windowsHide: true,
    detached: process.platform !== 'win32',
  })
  closeSync(log)
  enMarcha.add(hijo)
  const codigo = await new Promise<number>((listo) => {
    hijo.once('error', () => {
      listo(1)
    })
    hijo.once('close', (code) => {
      listo(code ?? 1)
    })
  })
  enMarcha.delete(hijo)
  return codigo
}
