import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import {
  circuitoSchema,
  conArchivo,
  estadoDelTramiteSchema,
  semaforoSchema,
  texto,
} from './comunes'

export const COLAS = [
  'por_enviar',
  'esperando_aprobacion',
  'por_vencer',
  'finalizar',
  'en_camino',
  'puede_esperar',
  'finalizadas',
] as const
export type Cola = (typeof COLAS)[number]

const vehiculoSchema = z.object({
  caso_uuid: z.string(),
  rp: z.number().nullable(),
  dominio: texto,
  marca: texto,
  modelo: texto,
  anio: z.number().nullable(),
})
export type VehiculoDelTramite = z.infer<typeof vehiculoSchema>

const filaSchema = z.object({
  uuid: z.string(),
  vehiculo: vehiculoSchema.nullable(),
  circuito: circuitoSchema,
  estado: estadoDelTramiteSchema,
  estado_etiqueta: z.string(),
  semaforo: semaforoSchema,
  semaforo_etiqueta: z.string(),
  dias_en_el_estado: z.number(),
  documentacion_en_bahia: z.boolean(),
  en_deposito: z.boolean(),
  en_camino: z.boolean(),
  fecha_fin_tramite: texto,
  dias_para_vencer: z.number().nullable(),
  reenvios: z.number(),
  urgente: z.boolean(),
})
export type FilaDeBandeja = z.infer<typeof filaSchema>

const totalesSchema = z.object({
  colas: z.record(z.enum(COLAS), z.number()),
  reiterativos: z.number(),
  en_camino_alcanza_con: z.number(),
})
export type TotalesDeBandeja = z.infer<typeof totalesSchema>

export const fetchBandeja = (cola: Cola, buscar: string, page: number) =>
  apiPage(`/tramites/bandeja${queryString({ cola, buscar, page })}`, { itemSchema: filaSchema })
export const fetchTotales = () => apiRequest('/tramites/bandeja/totales', { schema: totalesSchema })

const porDefinirSchema = vehiculoSchema.extend({ desde: z.string() })
export type BajaPorDefinir = z.infer<typeof porDefinirSchema>
export const fetchPorDefinir = () =>
  apiRequest('/tramites/por-definir', { schema: z.array(porDefinirSchema) })

const reenvioSchema = z.object({
  uuid: z.string(),
  numero: z.number(),
  propuesto_at: z.string(),
  enviado_at: texto,
  medio: z.enum(['correo', 'por_fuera']).nullable(),
  correo_registro: texto,
  envio_estado: z.enum(['pendiente', 'enviado', 'fallido']).nullable(),
  envio_error: texto,
  tramite: filaSchema,
})
export type Reenvio = z.infer<typeof reenvioSchema>
export const fetchReenvios = (page: number) =>
  apiPage(`/tramites/reenvios${queryString({ page })}`, { itemSchema: reenvioSchema })

const listadoSchema = z.object({
  cargadas: z.number(),
  renglones: z.array(
    z.object({
      fila: z.number(),
      dominio: texto,
      fecha: texto,
      resultado: z.string(),
      fecha_cargada: texto,
    }),
  ),
})
export type ResultadoDelListado = z.infer<typeof listadoSchema>
export const subirListadoDelDia = (archivo: File) =>
  apiRequest('/tramites/fechas-fin', {
    method: 'POST',
    body: conArchivo(archivo),
    schema: listadoSchema,
  })

export const pedirUrgente = (pedido: { rp: number; motivo: string }) =>
  apiRequest('/tramites/pedidos-urgentes', {
    method: 'POST',
    body: pedido,
    schema: z.object({ uuid: z.string() }),
  })
