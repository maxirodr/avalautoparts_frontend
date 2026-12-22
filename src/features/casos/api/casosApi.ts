import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import {
  companiaRefSchema,
  documentoFaltanteSchema,
  estadoSchema,
  itemSchema,
  opcionSchema,
} from './comunes'

export const casoEnBandejaSchema = z.object({
  uuid: z.string(),
  /** `null` mientras está por identificar: el RP lo toma al completarlo. */
  rp: z.number().nullable(),
  tipo_caso: opcionSchema.nullable(),
  estado: estadoSchema,
  ultimo_movimiento: estadoSchema.extend({ fecha: z.string().nullable() }).nullable(),
  tramite: estadoSchema.nullable(),
  donde: z.string().nullable(),
  vehiculo: z.object({
    dominio: z.string().nullable(),
    marca: z.string().nullable(),
    modelo: z.string().nullable(),
    submodelo: z.string().nullable(),
    anio: z.number().nullable(),
  }),
  numero_siniestro: z.string().nullable(),
  compania: companiaRefSchema.nullable(),
  complicado: z.boolean(),
  documentos_faltantes: z.array(documentoFaltanteSchema),
  estado_pago: estadoSchema.optional(),
})
export type CasoEnBandeja = z.infer<typeof casoEnBandejaSchema>

const resumenSchema = z.object({
  estados: z.record(z.string(), z.number()),
  movimientos: z.record(z.string(), z.number()),
  complicados: z.number(),
  companias: z.array(companiaRefSchema.extend({ total: z.number() })),
  ubicaciones: z.array(z.object({ uuid: z.string(), nombre: z.string(), total: z.number() })),
})
export type ResumenDeCasos = z.infer<typeof resumenSchema>

const opcionesSchema = z.object({
  tipos_caso: z.array(
    opcionSchema.extend({
      formularios: z.array(z.object({ parte: z.string(), etiqueta: z.string() })),
    }),
  ),
  variantes_08: z.array(opcionSchema),
  estados: z.array(estadoSchema),
  movimientos: z.array(estadoSchema),
  movimientos_manuales: z.array(z.string()),
  estados_pago: z.array(estadoSchema),
  marcas: z.array(itemSchema),
  combustibles: z.array(itemSchema),
  colores: z.array(itemSchema),
  provincias: z.array(itemSchema),
  tipos_documento: z.array(documentoFaltanteSchema),
})
export type OpcionesDeCasos = z.infer<typeof opcionesSchema>

export interface FiltrosDeCasos {
  estado: string
  movimiento: string
  tipo_caso: string
  estado_pago: string
  compania: string
  ubicacion: string
  complicado: string
  sin_factura: string
  buscar: string
  page: number
}

export const SIN_FILTROS: FiltrosDeCasos = {
  estado: '',
  movimiento: '',
  tipo_caso: '',
  estado_pago: '',
  compania: '',
  ubicacion: '',
  complicado: '',
  sin_factura: '',
  buscar: '',
  page: 1,
}

/** Los filtros como los lee el servidor: los que admiten varios valores van como lista. */
export function consultaDeCasos(filtros: FiltrosDeCasos): string {
  const { estado, movimiento, tipo_caso, estado_pago, ...simples } = filtros
  const listas = {
    'estado[]': estado,
    'movimiento[]': movimiento,
    'tipo_caso[]': tipo_caso,
    'estado_pago[]': estado_pago,
  }
  return queryString({ ...listas, ...simples })
}

export const fetchCasos = (filtros: FiltrosDeCasos) =>
  apiPage(`/casos${consultaDeCasos(filtros)}`, { itemSchema: casoEnBandejaSchema })

export const fetchResumenDeCasos = () => apiRequest('/casos/resumen', { schema: resumenSchema })
export const fetchOpcionesDeCasos = () => apiRequest('/casos/opciones', { schema: opcionesSchema })
export const fetchRpPropuesto = () =>
  apiRequest('/casos/rp-propuesto', { schema: z.object({ rp: z.number() }) })
export const fetchModelos = (marca: string) =>
  apiRequest(`/casos/marcas/${encodeURIComponent(marca)}/modelos`, { schema: z.array(itemSchema) })

const piezaSchema = z.object({
  pieza_uuid: z.string(),
  codigo: z.string().nullable(),
  descripcion: z.string(),
})
export type PiezaDelCatalogo = z.infer<typeof piezaSchema>

/** Las piezas que se piden hoy para ese tipo de vehículo. */
export const fetchPiezasDelCatalogo = (tipoVehiculo: string) =>
  apiRequest(`/tramites/piezas-que-se-piden${queryString({ tipo_vehiculo: tipoVehiculo })}`, {
    schema: z.array(piezaSchema),
  })
