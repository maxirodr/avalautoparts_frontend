import { spawnSync } from 'node:child_process'

/** La salida de un comando que tiene que salir bien. */
export function salidaDe(comando: string, args: string[], cwd: string): string {
  const { status, stdout, stderr } = spawnSync(comando, args, {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    maxBuffer: 64 * 1024 * 1024,
  })
  if (status !== 0) throw new Error(`Falló ${comando} ${args.join(' ')}: ${stdout}${stderr}`)
  return stdout.trim()
}

/** El commit de esa carpeta, avisando si tiene cambios sin commitear. */
export function commit(carpeta: string): string {
  const corto = salidaDe('git', ['rev-parse', '--short', 'HEAD'], carpeta)
  const sucio = salidaDe('git', ['status', '--porcelain'], carpeta) !== ''
  return sucio ? `${corto} con cambios sin commitear` : corto
}
