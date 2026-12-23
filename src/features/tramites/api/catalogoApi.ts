import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { texto } from './comunes'

const piezaDelCatalogoSchema = z.object({
  uuid: z.string(),
  codigo: texto,
  descripcion: z.string(),
  clase: texto,
  requiere_ingeniero: z.boolean(),
  condicion_entrega: texto,
  pedida: z.boolean(),
  desde: texto,
  cambio_programado: z.object({ pedida: z.boolean(), desde: z.string() }).nullable(),
})
export type PiezaDelCatalogo = z.infer<typeof piezaDelCatalogoSchema>

const catalogoSchema = z.object({ pedidas: z.number(), piezas: z.array(piezaDelCatalogoSchema) })

export const fetchCatalogo = () => apiRequest('/tramites/catalogo', { schema: catalogoSchema })

export interface CambioDePedidas {
  piezas: string[]
  pedida: boolean
  desde: string | null
}
export const cambiarPedidas = (cambio: CambioDePedidas) =>
  apiRequest('/tramites/catalogo/pedidas', { method: 'PUT', body: cambio, schema: catalogoSchema })
