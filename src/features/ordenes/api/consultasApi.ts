import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { fotoSchema, personaSchema, piezaPedida, sumarFoto, vehiculoSchema } from './comun'

const estadoSchema = z.enum(['abierta', 'respondida', 'cerrada'])
export type EstadoDeConsulta = z.infer<typeof estadoSchema>

const mensajeSchema = z.object({
  uuid: z.string(),
  autor: personaSchema.nullable(),
  de_buscador: z.boolean(),
  texto: z.string().nullable(),
  foto: fotoSchema.nullable(),
  created_at: z.string(),
})
export type Mensaje = z.infer<typeof mensajeSchema>

export const consultaSchema = z.object({
  uuid: z.string(),
  estado: estadoSchema,
  /** La palabra del cliente para ese estado. */
  estado_etiqueta: z.string(),
  /** El primer mensaje del vendedor. */
  pregunta: z.string().nullable(),
  pieza: z.object({
    ...piezaPedida,
    /** True: figura sugerida y el buscador la confirma al verla. Null: no estaba cargada. */
    a_confirmar: z.boolean().nullable(),
  }),
  vehiculo: vehiculoSchema.nullable(),
  ubicacion: z.string().nullable(),
  vendedor: personaSchema.nullable(),
  buscador: personaSchema.nullable(),
  creada_at: z.string(),
  respondida_at: z.string().nullable(),
  minutos_de_respuesta: z.number().nullable(),
  cerrada_at: z.string().nullable(),
  orden_uuid: z.string().nullable(),
  /** En los listados no viaja el hilo. */
  mensajes: z.array(mensajeSchema).nullable(),
})
export type Consulta = z.infer<typeof consultaSchema>

const BASE = '/ordenes/consultas'
export const CLAVE_CONSULTAS = ['ordenes', 'consultas'] as const
export const claveDeConsulta = (uuid: string) => [...CLAVE_CONSULTAS, 'una', uuid] as const
const una = (uuid: string, accion = '') => `${BASE}/${encodeURIComponent(uuid)}${accion}`

export const fetchConsultas = (estado: EstadoDeConsulta | null, page: number) =>
  apiPage(`${BASE}${queryString({ estado, page })}`, { itemSchema: consultaSchema })

export const fetchConsulta = (uuid: string) => apiRequest(una(uuid), { schema: consultaSchema })

export interface NuevaConsulta {
  /** Nace en el equipo: reenviar la misma no la duplica. */
  uuid: string
  caso_uuid: string
  pieza_catalogo_uuid: string
  pieza_uuid: string | null
  texto: string
}

export const crearConsulta = (consulta: NuevaConsulta) =>
  apiRequest(BASE, { method: 'POST', body: consulta, schema: consultaSchema })

/** Texto, foto o las dos cosas. */
export async function mandarMensaje(uuid: string, texto: string, foto: File | null) {
  const datos = new FormData()
  if (texto !== '') datos.set('texto', texto)
  await sumarFoto(datos, foto)
  return apiRequest(una(uuid, '/mensajes'), { method: 'POST', body: datos, schema: consultaSchema })
}

export const cerrarConsulta = (uuid: string) =>
  apiRequest(una(uuid, '/cerrar'), { method: 'POST', schema: consultaSchema })

export const confirmarPiezaDeLaConsulta = (uuid: string) =>
  apiRequest(una(uuid, '/confirmar-pieza'), { method: 'POST', schema: consultaSchema })
