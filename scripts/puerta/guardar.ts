import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { salidaDe } from './comandos.ts'

interface Guardado {
  modulo: string
  texto: string
  /** Recortada por usuario, acción o parte, o sobre una base ya usada. */
  parcial: boolean
  informesDir: string
  frontendDir: string
  backendDir: string
}

/** El commit para el nombre del archivo, marcado si la carpeta tenía cambios sin commitear. */
function marca(carpeta: string): string {
  const corto = salidaDe('git', ['rev-parse', '--short', 'HEAD'], carpeta)
  return salidaDe('git', ['status', '--porcelain'], carpeta) === '' ? corto : `${corto}-sucio`
}

const ahora = (): string =>
  new Date()
    .toLocaleString('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' })
    .replace(' ', '_')
    .replaceAll(':', '-')

/** Un nombre que todavía no existe: nunca se pisa una corrida anterior. */
function libre(carpeta: string, base: string): string {
  for (let intento = 1; ; intento += 1) {
    const archivo = resolve(carpeta, intento === 1 ? `${base}.md` : `${base}-${intento}.md`)
    if (!existsSync(archivo)) return archivo
  }
}

/**
 * Cada corrida deja su grilla con fecha y commits. Solo una completa (las tres partes, base
 * limpia) deja además el resumen en docs/qa/puertas del backend con el que se corrió.
 */
export function guardarInforme(guardado: Guardado): string[] {
  const { modulo, texto, parcial, informesDir, frontendDir, backendDir } = guardado
  mkdirSync(informesDir, { recursive: true })
  const nombre = `${modulo}_${ahora()}_front-${marca(frontendDir)}_backend-${marca(backendDir)}`
  const grilla = libre(informesDir, parcial ? `${nombre}.parcial` : nombre)
  writeFileSync(grilla, texto)
  if (parcial) return [grilla]
  const resumen = resolve(backendDir, 'docs/qa/puertas', `${modulo}.md`)
  writeFileSync(resumen, texto)
  return [grilla, resumen]
}
