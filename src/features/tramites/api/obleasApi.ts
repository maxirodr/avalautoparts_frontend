import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { conArchivo, texto } from './comunes'

export const TIPOS_DE_OBLEA = ['definitiva', 'provisoria', 'historica'] as const
export type TipoDeOblea = (typeof TIPOS_DE_OBLEA)[number]
export const NOMBRE_DEL_TIPO: Record<TipoDeOblea, string> = {
  definitiva: 'Definitivas',
  provisoria: 'Provisorias',
  historica: 'Históricas',
}
const tipoSchema = z.enum(TIPOS_DE_OBLEA)

const cuentaSchema = z.object({
  compradas: z.number(),
  llegadas: z.number(),
  asignadas: z.number(),
  dadas_de_baja: z.number(),
  disponibles: z.number(),
})
export type CuentaDeObleas = z.infer<typeof cuentaSchema>

const resumenSchema = z.object({
  por_tipo: z.record(tipoSchema, cuentaSchema),
  reposicion: z.object({
    disponibles: z.number(),
    nivel: z.number(),
    reponer: z.boolean(),
    meses: z.number(),
    vehiculos_por_mes: z.number(),
    piezas_por_vehiculo: z.number(),
  }),
})
export type ResumenDeObleas = z.infer<typeof resumenSchema>

const obleaSchema = z.object({
  uuid: z.string(),
  numero: z.string(),
  tipo: tipoSchema,
  estado: z.string(),
  perdida_at: texto,
  motivo: texto,
  pieza: texto,
  tramite_uuid: texto,
  rp: z.number().nullable(),
  dominio: texto,
})
export type Oblea = z.infer<typeof obleaSchema>

const compraSchema = z.object({
  uuid: z.string(),
  tipo: tipoSchema,
  compradas: z.number(),
  comprada_el: z.string(),
  llegaron: z.number(),
  llegada_el: texto,
  observacion: texto,
  comprobante_uuid: texto,
})
export type CompraDeObleas = z.infer<typeof compraSchema>

export interface FiltrosDeObleas {
  estado: string
  tipo: string
  buscar: string
}

export const fetchResumen = () => apiRequest('/tramites/obleas/resumen', { schema: resumenSchema })
export const fetchObleas = (filtros: FiltrosDeObleas, page: number) =>
  apiPage(`/tramites/obleas${queryString({ ...filtros, page })}`, { itemSchema: obleaSchema })
export const fetchParaPegar = (page: number) =>
  apiPage(`/tramites/obleas/para-pegar${queryString({ page })}`, { itemSchema: obleaSchema })
export const fetchCompras = (page: number) =>
  apiPage(`/tramites/obleas/compras${queryString({ page })}`, { itemSchema: compraSchema })

export interface CompraNueva {
  tipo: string
  cantidad: string
  fecha: string
  observacion: string
  archivo: File | null
}
export function registrarCompra({ archivo, ...datos }: CompraNueva) {
  const body = new FormData()
  for (const [campo, valor] of Object.entries(datos)) if (valor !== '') body.set(campo, valor)
  if (archivo !== null) body.set('archivo', archivo)
  return apiRequest('/tramites/obleas/compras', { method: 'POST', body, schema: compraSchema })
}

export type ObleasQueLlegaron = { numeros: string[] } | { desde: string; hasta: string }
export const registrarLlegada = (
  compra: string,
  llegada: ObleasQueLlegaron & { fecha: string; confirmar: boolean },
) =>
  apiRequest(`/tramites/obleas/compras/${encodeURIComponent(compra)}/llegadas`, {
    method: 'POST',
    body: llegada,
    schema: compraSchema,
  })
export const registrarPerdida = (oblea: string, motivo: string) =>
  apiRequest(`/tramites/obleas/${encodeURIComponent(oblea)}/perdida`, {
    method: 'POST',
    body: { motivo },
    schema: obleaSchema,
  })
export const adjuntarDenuncia = (oblea: string, archivo: File) =>
  apiRequest(`/tramites/obleas/${encodeURIComponent(oblea)}/denuncia`, {
    method: 'POST',
    body: conArchivo(archivo),
    schema: obleaSchema,
  })
