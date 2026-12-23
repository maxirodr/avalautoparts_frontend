import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import { conArchivo, piezaSchema, texto } from './comunes'

const resumenSchema = z.object({
  uuid: z.string(),
  estado: z.enum(['leida', 'aplicada', 'con_errores']),
  piezas: z.number(),
  avisos: z.array(z.string()).nullable(),
  archivo_uuid: z.string(),
  nombre: texto,
  subida_at: z.string(),
  subida_por: texto,
  cargada_at: texto,
})
export type ResumenDePlanilla = z.infer<typeof resumenSchema>

const renglonSchema = z.object({
  fila: z.number(),
  descripcion: z.string(),
  numero: texto,
  pieza: piezaSchema.nullable(),
  grupo: z.enum(['listo', 'a_revisar', 'con_error']),
  detalle: texto,
  cargado: z.boolean(),
  sugerencias: z.array(piezaSchema),
})
export type Renglon = z.infer<typeof renglonSchema>

const planillaSchema = resumenSchema.extend({
  tramite_uuid: z.string(),
  se_puede_cargar: z.boolean(),
  falta_constancia_ingeniero: z.boolean(),
  diferencias_con_la_ficha: z.array(
    z.object({ campo: z.string(), en_la_ficha: texto, en_la_planilla: texto }),
  ),
  totales: z.object({
    listos: z.number(),
    a_revisar: z.number(),
    con_error: z.number(),
    cargados: z.number(),
  }),
  renglones: z.array(renglonSchema),
  declaradas_que_no_vinieron: z.array(piezaSchema),
})
export type Planilla = z.infer<typeof planillaSchema>

const deTramite = (uuid: string) => `/tramites/${encodeURIComponent(uuid)}/planillas`
const deLaPlanilla = (uuid: string) => `/tramites/planillas/${encodeURIComponent(uuid)}`

export const fetchPlanillas = (tramite: string) =>
  apiRequest(deTramite(tramite), { schema: z.array(resumenSchema) })
export const fetchPlanilla = (uuid: string) =>
  apiRequest(deLaPlanilla(uuid), { schema: planillaSchema })
export const subirPlanilla = (tramite: string, archivo: File) =>
  apiRequest(deTramite(tramite), {
    method: 'POST',
    body: conArchivo(archivo),
    schema: planillaSchema,
  })
export const elegirPieza = (
  uuid: string,
  renglon: { fila: number; pieza_uuid: string; recordar: boolean },
) =>
  apiRequest(`${deLaPlanilla(uuid)}/renglones`, {
    method: 'PUT',
    body: { filas: [renglon] },
    schema: planillaSchema,
  })
export const cargarPlanilla = (uuid: string, confirmar: boolean) =>
  apiRequest(`${deLaPlanilla(uuid)}/cargar`, {
    method: 'POST',
    body: { confirmar },
    schema: planillaSchema,
  })
