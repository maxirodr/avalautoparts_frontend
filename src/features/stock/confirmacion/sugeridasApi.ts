import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { achicarFoto } from '@/shared/offline/achicarFoto'
import type { Conservacion } from '../api/stockApi'

const vehiculo = {
  uuid: z.string(),
  rp: z.number().nullable(),
  dominio: z.string().nullable(),
  marca: z.string().nullable(),
  modelo: z.string().nullable(),
  anio: z.number().nullable(),
  ubicacion: z.string().nullable(),
}

const conSugeridasSchema = z.object({
  ...vehiculo,
  foto_url_miniatura: z.string().nullable(),
  sugeridas: z.number(),
})
export type VehiculoConSugeridas = z.infer<typeof conSugeridasSchema>

const delVehiculoSchema = z.object({
  vehiculo: z.object({
    ...vehiculo,
    fotos: z.array(z.object({ uuid: z.string(), url: z.string(), url_miniatura: z.string() })),
  }),
  piezas: z.array(
    z.object({ uuid: z.string(), nombre: z.string(), con_documentacion: z.boolean() }),
  ),
})
export type SugeridasDelVehiculo = z.infer<typeof delVehiculoSchema>
export type PiezaSugerida = SugeridasDelVehiculo['piezas'][number]

/** Lo que se vio de una pieza: está, con su estado si se quiso decir, o no está. */
export type Revision =
  | { resultado: 'confirmada'; estado_conservacion: Conservacion | null }
  | { resultado: 'descartada' }
/** Por uuid de pieza. La que no se marcó sigue sugerida. */
export type Revisiones = Readonly<Record<string, Revision>>

export const fetchVehiculosConSugeridas = (page: number) =>
  apiPage(`/stock/piezas-sugeridas${queryString({ page })}`, { itemSchema: conSugeridasSchema })

export const fetchSugeridas = (caso: string) =>
  apiRequest(`/stock/vehiculos/${encodeURIComponent(caso)}/piezas-sugeridas`, {
    schema: delVehiculoSchema,
  })

export const confirmarTanda = (caso: string, revisiones: Revisiones) =>
  apiRequest(`/stock/vehiculos/${encodeURIComponent(caso)}/confirmaciones`, {
    method: 'POST',
    body: {
      piezas: Object.entries(revisiones).map(([uuid, revision]) => ({ uuid, ...revision })),
    },
    schema: z.object({ revisadas: z.number() }),
  })

export async function subirFotoDePieza(pieza: string, archivo: File) {
  const { bytes, mime, nombre } = await achicarFoto(archivo)
  const datos = new FormData()
  datos.set('foto', new Blob([bytes], { type: mime }), nombre)
  return apiRequest(`/stock/piezas/${encodeURIComponent(pieza)}/fotos`, {
    method: 'POST',
    body: datos,
    schema: z.object({ uuid: z.string() }),
  })
}
