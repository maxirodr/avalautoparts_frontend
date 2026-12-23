import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import {
  circuitoSchema,
  conArchivo,
  estadoDelTramiteSchema,
  mapaDe,
  papelSchema,
  piezaSchema,
  semaforoSchema,
  texto,
  type Circuito,
} from './comunes'

const piezaDeLaListaSchema = piezaSchema.extend({
  requiere_ingeniero: z.boolean(),
  exige_numero_grabado: z.boolean(),
  numero_grabado: texto,
  falta_numero_grabado: z.boolean(),
  numero_etiqueta: texto,
  destildada: z.boolean(),
})
export type PiezaDeLaLista = z.infer<typeof piezaDeLaListaSchema>

const reenvioSchema = z.object({
  medio: z.enum(['correo', 'por_fuera']).nullable(),
  correo_registro: texto,
  confirmado_por: texto,
  confirmado_at: texto,
  envio_estado: z.enum(['pendiente', 'enviado', 'fallido']).nullable(),
  envio_error: texto,
})
export type UltimoReenvio = z.infer<typeof reenvioSchema>

export const tramiteSchema = z.object({
  uuid: z.string(),
  caso: z
    .object({
      uuid: z.string(),
      rp: z.number().nullable(),
      dominio: texto,
      marca: texto,
      modelo: texto,
      anio: z.number().nullable(),
    })
    .nullable(),
  circuito: circuitoSchema,
  estado: estadoDelTramiteSchema,
  estado_etiqueta: z.string(),
  semaforo: semaforoSchema,
  semaforo_etiqueta: z.string(),
  documentacion_en_bahia_at: texto,
  enviado_at: texto,
  finalizado_at: texto,
  rechazo_motivo: texto,
  fecha_fin_tramite: texto,
  dias_para_vencer: z.number().nullable(),
  reenvio_propuesto: z.boolean(),
  reenvios: z.number(),
  correo_registro: texto,
  ultimo_reenvio: reenvioSchema.nullable(),
  papeles: mapaDe(papelSchema),
  ingeniero: z.object({
    hace_falta: z.boolean(),
    anexo_emitido_at: texto,
    anexo_desactualizado: z.boolean(),
    papeles: mapaDe(papelSchema),
    completa: z.boolean(),
  }),
  lista: z.object({
    congelada_at: texto,
    armada_por: texto,
    codigo_inscripcion: z.union([z.string(), z.number()]).nullable(),
    piezas: z.array(piezaDeLaListaSchema),
  }),
  historia: z.array(
    z.object({
      estado: estadoDelTramiteSchema,
      estado_etiqueta: z.string(),
      motivo: texto,
      cuando: z.string(),
      quien: texto,
    }),
  ),
})
export type Tramite = z.infer<typeof tramiteSchema>

const ruta = (uuid: string) => `/tramites/${encodeURIComponent(uuid)}`

export const fetchTramite = (uuid: string) => apiRequest(ruta(uuid), { schema: tramiteSchema })

const posibleSchema = piezaSchema.extend({
  requiere_ingeniero: z.boolean(),
  exige_numero_grabado: z.boolean(),
})
export type PiezaPosible = z.infer<typeof posibleSchema>
export const fetchPiezasPosibles = (uuid: string) =>
  apiRequest(`${ruta(uuid)}/piezas-posibles`, { schema: z.array(posibleSchema) })

/** Los pasos que se registran con un `POST` y, si el servidor pregunta, se repiten con `confirmar`. */
export type Paso =
  | 'documentacion-en-bahia'
  | 'congelar-lista'
  | 'enviar'
  | 'rehacer'
  | 'anexo-ingeniero'
  | 'reenviar'
  | 'reenviado-por-fuera'
  | 'finalizar'
  | 'rechazar'

export const darPaso = (uuid: string, paso: Paso, datos: Record<string, unknown> = {}) =>
  apiRequest(`${ruta(uuid)}/${paso}`, { method: 'POST', body: datos, schema: tramiteSchema })

const cambiar = (uuid: string, que: string, body: unknown) =>
  apiRequest(`${ruta(uuid)}/${que}`, { method: 'PUT', body, schema: tramiteSchema })

export const guardarFechaFin = (uuid: string, fecha: string) =>
  cambiar(uuid, 'fecha-fin', { fecha })
export const guardarCircuito = (uuid: string, circuito: Circuito) =>
  cambiar(uuid, 'circuito', { circuito })
export const guardarCorreoDelRegistro = (uuid: string, correo: string) =>
  cambiar(uuid, 'correo-registro', { correo })

export interface PiezaElegida {
  pieza_uuid: string
  numero_grabado: string | null
}
export const guardarPiezas = (uuid: string, piezas: readonly PiezaElegida[]) =>
  cambiar(uuid, 'piezas', { piezas })

export const elegirTipoDeBaja = (casoUuid: string, circuito: Circuito) =>
  apiRequest(`/tramites/por-definir/${encodeURIComponent(casoUuid)}`, {
    method: 'POST',
    body: { circuito },
    schema: tramiteSchema,
  })

/** Los papeles del trámite se guardan con los demás documentos del vehículo. */
export const subirPapel = (casoUuid: string, tipo: string, archivo: File) =>
  apiRequest(`/casos/${encodeURIComponent(casoUuid)}/documentos`, {
    method: 'POST',
    body: conArchivo(archivo, { tipo }),
    schema: z.unknown(),
  })
