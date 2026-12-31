import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const vehiculoSchema = z.object({
  marca: z.string().nullable(),
  modelo: z.string().nullable(),
  version: z.string().nullable(),
  anio: z.number().nullable(),
  combustible: z.string().nullable(),
})
export type VehiculoDeLaPieza = z.infer<typeof vehiculoSchema>

const situacionSchema = z.enum([
  'puesta',
  'desarmada',
  'en_estanteria',
  'en_transito',
  'entregada',
  'compactada',
  'dada_de_baja',
])
const conservacionSchema = z.enum(['muy_bueno', 'bueno', 'regular', 'malo'])
const confirmacionSchema = z.enum(['sugerida', 'confirmada', 'descartada'])
const habilitacionSchema = z.enum(['no_aplica', 'pendiente', 'autorizada', 'habilitada'])
export type Situacion = z.infer<typeof situacionSchema>
export type Conservacion = z.infer<typeof conservacionSchema>
export type Confirmacion = z.infer<typeof confirmacionSchema>
export type Habilitacion = z.infer<typeof habilitacionSchema>

const comun = {
  uuid: z.string(),
  nombre: z.string(),
  rp: z.number().nullable(),
  oblea: z.string().nullable(),
  /** El código con el que figuraba en la planilla vieja. */
  codigo_historico: z.string().nullable(),
  /** Vehículo partido: en qué grupo está la pieza. */
  grupo: z.enum(['suelta', 'chasis', 'cabina']),
  /** Dónde está; `estructura` = sigue puesta en una parte del vehículo partido. */
  donde: z.string(),
  ubicacion: z.string().nullable(),
  situacion: situacionSchema,
  confirmacion: confirmacionSchema,
  con_documentacion: z.boolean(),
  estado_conservacion: conservacionSchema.nullable(),
}

export const piezaSchema = z.object({
  ...comun,
  vehiculo: vehiculoSchema,
  /** Espera el trámite: se consulta, pero todavía no se vende. */
  pendiente_de_habilitacion: z.boolean(),
  paso_del_tramite: z.string().nullable(),
  foto_url: z.string().nullable(),
  foto_url_miniatura: z.string().nullable(),
  foto_es_del_vehiculo: z.boolean(),
})
export type Pieza = z.infer<typeof piezaSchema>

const opcionSchema = z.object({ id: z.number(), nombre: z.string() })
export type Opcion = z.infer<typeof opcionSchema>
const opcionesSchema = z.object({
  piezas: z.array(opcionSchema),
  marcas: z.array(opcionSchema),
  modelos: z.array(opcionSchema.extend({ marca_id: z.number() })),
  combustibles: z.array(z.string()),
  ubicaciones: z.array(opcionSchema),
})
export type OpcionesDelMostrador = z.infer<typeof opcionesSchema>

export const fichaSchema = z.object({
  ...comun,
  vehiculo: vehiculoSchema.extend({ uuid: z.string(), dominio: z.string().nullable() }).nullable(),
  tiene_documento_propio: z.boolean(),
  habilitacion: habilitacionSchema,
  observacion: z.string().nullable(),
  /** Las propias de la pieza; si no tiene, se muestran las de su vehículo. */
  fotos: z.array(z.object({ uuid: z.string(), url: z.string(), url_miniatura: z.string() })),
  fotos_del_vehiculo: z.array(
    z.object({ uuid: z.string(), url: z.string(), url_miniatura: z.string() }),
  ),
  historia: z.array(
    z.object({
      que: z.string(),
      desde: z.string().nullable(),
      hacia: z.string(),
      motivo: z.string().nullable(),
      cuando: z.string(),
      quien: z.string().nullable(),
    }),
  ),
})
export type FichaDePieza = z.infer<typeof fichaSchema>

export const CAMPOS_DE_BUSQUEDA = [
  'pieza_catalogo_id',
  'rp',
  'oblea',
  'codigo_historico',
  'marca_id',
  'modelo_id',
  'anio',
  'version',
  'combustible',
  'ubicacion_id',
] as const
export type CampoDeBusqueda = (typeof CAMPOS_DE_BUSQUEDA)[number]
export type FiltrosDelMostrador = Partial<Record<CampoDeBusqueda, string>>

/** Con `signal`: una búsqueda nueva corta la anterior que todavía no volvió. */
export const buscarEnElMostrador = (
  filtros: FiltrosDelMostrador,
  page: number,
  signal: AbortSignal,
) =>
  apiPage(`/stock/mostrador${queryString({ ...filtros, page })}`, {
    itemSchema: piezaSchema,
    signal,
  })

export const fetchOpciones = () =>
  apiRequest('/stock/mostrador/opciones', { schema: opcionesSchema })

export const fetchFicha = (uuid: string) =>
  apiRequest(`/stock/piezas/${encodeURIComponent(uuid)}`, { schema: fichaSchema })
