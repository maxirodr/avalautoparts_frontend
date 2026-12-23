import type { z } from 'zod'
import { NetworkError } from '@/shared/api/apiErrors'
import { baseLocal } from './base'

const VIGENCIA_MS = 12 * 60 * 60 * 1000

export interface ConRespaldo<TData> {
  datos: TData
  /** Cuándo se guardó, si no hubo señal y es lo último que se tenía; `null` = recién traído. */
  guardadoAt: number | null
}

interface RespaldoOptions<TData> {
  /** De quién es: en un equipo compartido nadie ve lo de otro. */
  userId: string
  clave: string
  schema: z.ZodType<TData>
  traer: () => Promise<TData>
}

/**
 * Trae del servidor y deja una copia en el equipo; sin señal devuelve la última, si es de las
 * últimas 12 horas (ADR-006 §1). Cualquier otro error sale tal cual.
 */
export async function traerConRespaldo<TData>({
  userId,
  clave,
  schema,
  traer,
}: RespaldoOptions<TData>): Promise<ConRespaldo<TData>> {
  const claveLocal = `${userId}:${clave}`
  try {
    const datos = await traer()
    await guardar(claveLocal, datos)
    return { datos, guardadoAt: null }
  } catch (error: unknown) {
    if (!(error instanceof NetworkError)) throw error
    const copia = await leerRespaldo(claveLocal, schema)
    if (copia === null) throw error
    return copia
  }
}

async function guardar(clave: string, datos: unknown): Promise<void> {
  try {
    await (await baseLocal()).put('respaldos', { clave, datos, guardadoAt: Date.now() })
  } catch (error: unknown) {
    // Sin lugar o almacenamiento bloqueado: con señal todo sigue andando.
    console.warn('No se pudo guardar la copia para usar sin señal.', error)
  }
}

async function leerRespaldo<TData>(
  clave: string,
  schema: z.ZodType<TData>,
): Promise<ConRespaldo<TData> | null> {
  const copia = await (await baseLocal()).get('respaldos', clave)
  if (copia === undefined || Date.now() - copia.guardadoAt > VIGENCIA_MS) return null
  const leida = schema.safeParse(copia.datos)
  return leida.success ? { datos: leida.data, guardadoAt: copia.guardadoAt } : null
}

/** Al cerrar sesión: las copias de esa persona no quedan en el equipo. */
export async function borrarRespaldos(userId: string): Promise<void> {
  const db = await baseLocal()
  const claves = await db.getAllKeys('respaldos')
  await Promise.all(
    claves
      .filter((clave) => clave.startsWith(`${userId}:`))
      .map((clave) => db.delete('respaldos', clave)),
  )
}
