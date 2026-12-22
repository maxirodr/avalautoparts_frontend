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

/** Lo pedido por parámetro, o todo. Lo que se deja afuera sale "sin probar": nunca en verde. */
export function elegir(pedido: string | undefined, todos: string[], que: string): string[] {
  if (pedido === undefined) return todos
  const elegidos = pedido.split(',')
  const desconocidos = elegidos.filter((uno) => !todos.includes(uno))
  if (desconocidos.length > 0) throw new Error(`No existe ${que}: ${desconocidos.join(', ')}.`)
  return elegidos
}
