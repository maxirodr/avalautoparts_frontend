import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { z } from 'zod'
import type { Escenario, Escenarios } from './escenario.ts'
import type { EnPantalla, Pantallas } from './pantalla.ts'

const carpeta = resolve(import.meta.dirname, '..', '..', 'e2e-real', 'puertas')

const moduloSchema = z.object({
  escenarios: z.record(
    z.string(),
    z.union([
      z.object({ sinProbar: z.string().min(1) }),
      z.custom<Escenario>((valor) => typeof valor === 'function'),
    ]),
  ),
})

/** Los escenarios de un módulo: lo que exporta e2e-real/puertas/<modulo>.ts. */
export async function cargarEscenarios(modulo: string): Promise<Escenarios> {
  const archivo = resolve(carpeta, `${modulo}.ts`)
  if (!existsSync(archivo)) throw new Error(`Faltan los escenarios del módulo: ${archivo}`)
  const leido: unknown = await import(pathToFileURL(archivo).href)
  return moduloSchema.parse(leido).escenarios
}

const pantallasSchema = z.object({
  pantallas: z.record(
    z.string(),
    z.union([
      z.object({ sinProbar: z.string().min(1) }),
      z.custom<EnPantalla>((valor) => z.object({ camino: z.unknown() }).safeParse(valor).success),
    ]),
  ),
})

/** Las pantallas del módulo, de e2e-real/puertas/<modulo>.pantallas.ts. Sin archivo, ninguna. */
export async function cargarPantallas(modulo: string): Promise<Pantallas> {
  const archivo = resolve(carpeta, `${modulo}.pantallas.ts`)
  if (!existsSync(archivo)) return {}
  const leido: unknown = await import(pathToFileURL(archivo).href)
  return pantallasSchema.parse(leido).pantallas
}
