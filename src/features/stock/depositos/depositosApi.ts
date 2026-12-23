import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

export const TIPOS_DE_ESTANTERIA = [
  { value: 'estanteria', label: 'Estantería' },
  { value: 'sector_deposito', label: 'Sector con nombre' },
] as const

const estanteriaSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  tipo: z.string(),
  /** `null` = sin tope. */
  capacidad: z.number().nullable(),
  ocupadas: z.number(),
  libres: z.number().nullable(),
  activo: z.boolean(),
})
export type Estanteria = z.infer<typeof estanteriaSchema>

const depositoSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  estanterias: z.array(estanteriaSchema),
})
export type Deposito = z.infer<typeof depositoSchema>

export const fetchDepositos = () =>
  apiRequest('/stock/depositos', { schema: z.array(depositoSchema) })

interface DatosDeEstanteria {
  nombre: string
  capacidad: number | null
}

export const crearEstanteria = (deposito: string, datos: DatosDeEstanteria & { tipo: string }) =>
  apiRequest(`/stock/depositos/${encodeURIComponent(deposito)}/estanterias`, {
    method: 'POST',
    body: datos,
    schema: z.unknown(),
  })

export const editarEstanteria = (uuid: string, datos: DatosDeEstanteria & { activo: boolean }) =>
  apiRequest(`/stock/estanterias/${encodeURIComponent(uuid)}`, {
    method: 'PUT',
    body: datos,
    schema: z.unknown(),
  })
