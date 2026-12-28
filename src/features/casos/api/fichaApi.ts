import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'
import {
  companiaRefSchema,
  documentoFaltanteSchema,
  estadoSchema,
  itemSchema,
  opcionSchema,
} from './comunes'
import { plataSchema } from './pagosApi'
import { posicionSchema, trasladoSchema } from './trasladosApi'

const texto = z.string().nullable()

const vehiculoSchema = z.object({
  dominio: texto,
  marca: itemSchema.nullable(),
  modelo: itemSchema.nullable(),
  submodelo: texto,
  anio: z.number().nullable(),
  tipo_vehiculo: texto,
  combustible: itemSchema.nullable(),
  tiene_gnc: z.boolean(),
  color: itemSchema.nullable(),
  marca_motor: texto,
  numero_motor: texto,
  marca_chasis: texto,
  numero_chasis: texto,
})
export type VehiculoDelCaso = z.infer<typeof vehiculoSchema>

const formularioSchema = z.object({
  parte: z.string(),
  parte_etiqueta: z.string(),
  numero_formulario: texto,
  numero_control: texto,
  numero_certificado_baja: texto,
  numero_tramite: texto,
  fecha: texto,
})

export const documentoSchema = z.object({
  uuid: z.string(),
  tipo: documentoFaltanteSchema,
  nombre: z.string(),
  observacion: texto,
  url: z.string(),
  subido_por: texto,
  subido_at: z.string(),
})
export type DocumentoDelCaso = z.infer<typeof documentoSchema>

export const fotoSchema = z.object({
  uuid: z.string(),
  orden: z.number(),
  url: z.string(),
  url_miniatura: z.string(),
  url_original: texto,
  created_at: z.string(),
})
export type FotoDelCaso = z.infer<typeof fotoSchema>

const movimientoSchema = z.object({
  uuid: z.string(),
  tipo: estadoSchema,
  fecha: z.string(),
  comentario: texto,
  por: texto,
})
export type MovimientoDelCaso = z.infer<typeof movimientoSchema>

export const fichaSchema = z.object({
  uuid: z.string(),
  rp: z.number().nullable(),
  tipo_caso: opcionSchema.nullable(),
  variante_08: opcionSchema.nullable(),
  estado: estadoSchema,
  fecha_alta: texto,
  clasificacion_normativa: z.object({ etiqueta: z.string() }),
  numero_siniestro: texto,
  compania: companiaRefSchema.nullable(),
  tramitador: z.object({ uuid: z.string(), nombre: z.string(), email: texto }).nullable(),
  vehiculo: vehiculoSchema.nullable(),
  formularios: z.array(formularioSchema),
  piezas_pedidas: z.array(z.object({ pieza: z.string(), recuperable: z.boolean() })),
  retiro: z.object({ provincia: itemSchema.nullable(), localidad: texto, datos: texto }),
  ubicacion_inicial: texto,
  comentario: texto,
  complicado: z.boolean(),
  complicado_motivo: texto,
  anulacion: z.object({ pedido: texto, motivo: texto, anulado_at: texto }).nullable(),
  documentos: z.array(documentoSchema),
  documentos_faltantes: z.array(documentoFaltanteSchema),
  fotos: z.array(fotoSchema),
  movimientos: z.array(movimientoSchema),
  posicion: posicionSchema.nullable(),
  traslados: z.array(trasladoSchema),
  tramite: estadoSchema.nullable(),
  donde: texto,
  // Solo llegan para quien puede ver el costo.
  ...plataSchema.partial().shape,
})
export type FichaDelCaso = z.infer<typeof fichaSchema>

const ruta = (uuid: string) => `/casos/${encodeURIComponent(uuid)}`

export const fetchFichaDelCaso = (uuid: string) => apiRequest(ruta(uuid), { schema: fichaSchema })

export const crearCaso = (caso: object) =>
  apiRequest('/casos', { method: 'POST', body: caso, schema: fichaSchema })
export const completarCaso = (uuid: string, caso: object) =>
  apiRequest(`${ruta(uuid)}/completar`, { method: 'POST', body: caso, schema: fichaSchema })
export const editarCaso = (uuid: string, caso: object) =>
  apiRequest(ruta(uuid), { method: 'PUT', body: caso, schema: fichaSchema })

export interface DocumentoNuevo {
  tipo: string
  archivo: File
  observacion: string
}

export function subirDocumento(uuid: string, { tipo, archivo, observacion }: DocumentoNuevo) {
  const body = new FormData()
  body.set('tipo', tipo)
  body.set('archivo', archivo)
  if (observacion !== '') body.set('observacion', observacion)
  return apiRequest(`${ruta(uuid)}/documentos`, { method: 'POST', body, schema: documentoSchema })
}

export function subirFoto(uuid: string, foto: File) {
  const body = new FormData()
  body.set('foto', foto)
  return apiRequest(`${ruta(uuid)}/fotos`, { method: 'POST', body, schema: fotoSchema })
}

export interface Recorte {
  x: number
  y: number
  ancho: number
  alto: number
}

/** Sin recorte, la foto entera queda centrada sobre fondo blanco. */
export const encuadrarFoto = (uuid: string, foto: string, recorte: Recorte | null) =>
  apiRequest(`${ruta(uuid)}/fotos/${encodeURIComponent(foto)}/encuadre`, {
    method: 'PUT',
    body: { recorte },
    schema: fotoSchema,
  })
