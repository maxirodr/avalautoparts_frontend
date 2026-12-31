import { z } from 'zod'
import { apiPage } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { vehiculoSchema } from './comun'

/** Un vehículo de la lista de los más desarmados: cuánto le sacaron y cuánto le queda puesto. */
const desarmadoSchema = z.object({
  vehiculo: vehiculoSchema.extend({ ubicacion: z.string().nullable() }),
  piezas: z.object({
    total: z.number(),
    puestas: z.number(),
    desarmadas: z.number(),
    en_deposito: z.number(),
    entregadas: z.number(),
    dadas_de_baja: z.number(),
  }),
  porcentaje_desarmado: z.number(),
  ordenes_abiertas: z.number(),
})
export type VehiculoDesarmado = z.infer<typeof desarmadoSchema>

export const CLAVE_MAS_DESARMADOS = ['ordenes', 'mas-desarmados'] as const

export const fetchMasDesarmados = (page: number) =>
  apiPage(`/ordenes/mas-desarmados${queryString({ page })}`, { itemSchema: desarmadoSchema })
