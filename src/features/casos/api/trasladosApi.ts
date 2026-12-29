import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { estadoSchema } from './comunes'

const texto = z.string().nullable()
/** El costo solo viene para quien puede verlo. */
const costo = z.number().nullable().optional()

const vehiculoSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  dominio: texto,
  marca: texto,
  modelo: texto,
  anio: z.number().nullable(),
  numero_chasis: texto,
  numero_motor: texto,
  complicado: z.boolean(),
})
export type VehiculoQueViaja = z.infer<typeof vehiculoSchema>

/** Los lugares van por uuid; el nombre sale de la lista de ubicaciones. */
export const posicionSchema = z.object({
  en_viaje: z.boolean(),
  ubicacion: texto,
  origen: texto,
  destino: texto,
  desde: texto,
})
export type Posicion = z.infer<typeof posicionSchema>

const tramoSchema = z.object({
  uuid: z.string(),
  orden: z.number(),
  origen: z.string(),
  destino: z.string(),
  batea: z.object({ uuid: z.string(), numero: z.number() }).nullable(),
  grua_propia: z.boolean(),
  transporte: z.object({ uuid: z.string(), razon_social: z.string() }).nullable(),
  chofer: texto,
  costo,
  comentario: texto,
  salida_at: texto,
  llegada_at: texto,
  cancelado_at: texto,
})
export type Tramo = z.infer<typeof tramoSchema>

export const trasladoSchema = z.object({
  uuid: z.string(),
  numero_orden: z.number(),
  estado: estadoSchema,
  origen: z.string(),
  destino: z.string(),
  emitida_at: z.string(),
  comentario: texto,
  responsable: texto.optional(),
  vehiculo: vehiculoSchema.nullable(),
  tramos: z.array(tramoSchema),
})
export type Traslado = z.infer<typeof trasladoSchema>

const bateaSchema = z.object({
  uuid: z.string(),
  numero: z.number(),
  estado: z.enum(['armada', 'en_viaje', 'terminada', 'cancelada']),
  origen: z.string(),
  destino: z.string(),
  transporte: z.object({
    uuid: z.string(),
    razon_social: z.string(),
    cuit: texto,
    propio: z.boolean(),
  }),
  chofer: texto,
  costo_total: costo,
  comentario: texto,
  remito_talonario: texto,
  cot: texto,
  responsable: texto.optional(),
  armada_at: z.string(),
  salida_at: texto,
  llegada_at: texto,
  unidades: z.array(vehiculoSchema.extend({ numero_orden: z.number(), costo })),
})
export type Batea = z.infer<typeof bateaSchema>

const vehiculoParadoSchema = vehiculoSchema.extend({
  posicion: posicionSchema.nullable(),
  apto: z.boolean(),
  motivo_no_apto: texto,
})
export type VehiculoParado = z.infer<typeof vehiculoParadoSchema>

const lugarLibreSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  tope: z.number(),
  ocupados: z.number(),
  libres: z.number(),
})
export type LugarLibre = z.infer<typeof lugarLibreSchema>

const ubicacionSchema = z.object({ uuid: z.string(), nombre: z.string(), activo: z.boolean() })
export type Ubicacion = z.infer<typeof ubicacionSchema>

const transporteSchema = z.object({
  uuid: z.string(),
  razon_social: z.string(),
  cuit: texto,
  propio: z.boolean(),
  emails: z.array(z.string()).nullable(),
  telefono: texto,
  direccion: texto,
  activo: z.boolean(),
})
export type Transporte = z.infer<typeof transporteSchema>

/** Quién lo lleva, con qué costo (en centavos) y con qué comentario. */
export interface ViajePedido {
  grua_propia: boolean
  transporte: string | null
  chofer: string | null
  costo: number | null
  comentario: string | null
}

const enc = encodeURIComponent
const enviar = (ruta: string, body: object, method: 'POST' | 'PUT' = 'POST') =>
  apiRequest(ruta, { method, body, schema: trasladoSchema })
const enviarBatea = (ruta: string, body: object, method: 'POST' | 'PUT' = 'POST') =>
  apiRequest(ruta, { method, body, schema: bateaSchema })

export const fetchUbicaciones = () =>
  apiRequest('/predio/ubicaciones', { schema: z.array(ubicacionSchema) })
export const fetchTransportes = (filtros: Record<string, string | number>) =>
  apiPage(`/casos/transportes${queryString(filtros)}`, { itemSchema: transporteSchema })
export const guardarTransporte = (uuid: string | null, body: object) =>
  apiRequest(uuid === null ? '/casos/transportes' : `/casos/transportes/${enc(uuid)}`, {
    method: uuid === null ? 'POST' : 'PUT',
    body,
    schema: transporteSchema,
  })

export const fetchVehiculosEnLogistica = (filtros: Record<string, string | number>) =>
  apiPage(`/casos/logistica/vehiculos${queryString(filtros)}`, {
    itemSchema: vehiculoParadoSchema,
  })
export const fetchLugaresLibres = () =>
  apiRequest('/casos/logistica/lugares-libres', { schema: z.array(lugarLibreSchema) })
export const fetchTraslados = (page: number) =>
  apiPage(`/casos/traslados?page=${page}`, { itemSchema: trasladoSchema })

export const emitirTraslado = (
  caso: string,
  body: ViajePedido & { origen: string; destino: string; primera_parada: string | null },
) => enviar(`/casos/${enc(caso)}/traslados`, body)
export const agregarTramo = (traslado: string, body: ViajePedido & { destino: string }) =>
  enviar(`/casos/traslados/${enc(traslado)}/tramos`, body)
export const corregirTramo = (tramo: string, body: ViajePedido) =>
  enviar(`/casos/tramos/${enc(tramo)}`, body, 'PUT')

export type Paso = 'salida' | 'llegada' | 'cancelar'
export const moverTramo = (tramo: string, paso: Paso, fecha: string | null) =>
  enviar(`/casos/tramos/${enc(tramo)}/${paso}`, paso === 'cancelar' ? {} : { fecha })

export const fetchBateas = (todas: boolean, page: number) =>
  apiPage(`/casos/bateas?todas=${todas ? 1 : 0}&page=${page}`, { itemSchema: bateaSchema })
export const fetchBatea = (uuid: string) =>
  apiRequest(`/casos/bateas/${enc(uuid)}`, { schema: bateaSchema })
export const armarBatea = (
  body: ViajePedido & { casos: string[]; origen: string; destino: string },
) => enviarBatea('/casos/bateas', body)
export const corregirBatea = (
  uuid: string,
  body: ViajePedido & { remito_talonario: string | null; cot: string | null },
) => enviarBatea(`/casos/bateas/${enc(uuid)}`, body, 'PUT')
export const moverBatea = (uuid: string, paso: Paso, fecha: string | null) =>
  enviarBatea(`/casos/bateas/${enc(uuid)}/${paso}`, paso === 'cancelar' ? {} : { fecha })
