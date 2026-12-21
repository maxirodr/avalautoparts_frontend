import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

export const tramitadorSchema = z.object({
  id: z.number(),
  uuid: z.string(),
  nombre: z.string(),
  email: z.string().nullable(),
  telefono: z.string().nullable(),
  activo: z.boolean(),
})
export type Tramitador = z.infer<typeof tramitadorSchema>

export const companiaSchema = z.object({
  id: z.number(),
  uuid: z.string(),
  razon_social: z.string(),
  cuit: z.string().nullable(),
  emails: z.array(z.string()).nullable(),
  telefono: z.string().nullable(),
  direccion: z.string().nullable(),
  costo_04c: z.string().nullable(),
  activo: z.boolean(),
  tramitadores: z.array(tramitadorSchema).optional(),
})
export type Compania = z.infer<typeof companiaSchema>

export interface FiltrosDeCompanias {
  buscar?: string
  solo_activas?: number
  page?: number
  per_page?: number
}

export const fetchCompanias = (filtros: FiltrosDeCompanias) =>
  apiPage(`/casos/companias${queryString({ ...filtros })}`, { itemSchema: companiaSchema })
export const fetchCompania = (uuid: string) =>
  apiRequest(`/casos/companias/${encodeURIComponent(uuid)}`, { schema: companiaSchema })
