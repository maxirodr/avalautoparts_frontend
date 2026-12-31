import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'
import { piezaDeDepositoSchema } from '../deposito/depositoApi'

const tipoSchema = z.enum(['chasis', 'cabina'])
export type TipoDeParte = z.infer<typeof tipoSchema>

/** Una parte del vehículo partido: conserva el RP del vehículo y tiene su propio lugar. */
const estructuraSchema = z.object({
  uuid: z.string(),
  tipo: tipoSchema,
  estado: z.enum(['guardada', 'compactada', 'vendida_como_corte']),
  rp: z.number().nullable(),
  caso_uuid: z.string().nullable(),
  vehiculo: z.string().nullable(),
  /** Siempre en palabras: el sector, el lugar del depósito o que todavía no tiene. */
  ubicacion: z.string(),
  en_deposito: z.boolean(),
  desde: z.string().nullable(),
  piezas_puestas: z.number(),
  partido_at: z.string(),
})
export type Estructura = z.infer<typeof estructuraSchema>

const grupoSchema = z.array(piezaDeDepositoSchema)

/** Las piezas del vehículo en sus tres grupos, con dónde está cada parte. */
const vehiculoPartidoSchema = z.object({
  vehiculo: z.object({
    uuid: z.string().nullable(),
    rp: z.number().nullable(),
    dominio: z.string().nullable(),
    marca: z.string().nullable(),
    modelo: z.string().nullable(),
    anio: z.number().nullable(),
    tipo_vehiculo: z.string().nullable(),
    /** Del vehículo entero; partido, cada parte tiene la suya. */
    ubicacion: z.string().nullable(),
  }),
  partido: z.boolean(),
  /** Solo la camioneta y el camión separan la cabina: lo dice el servidor. */
  lleva_cabina: z.boolean(),
  estructuras: z.array(estructuraSchema),
  grupos: z.object({ sueltas: grupoSchema, chasis: grupoSchema, cabina: grupoSchema.nullable() }),
})
export type VehiculoPartido = z.infer<typeof vehiculoPartidoSchema>

const enc = encodeURIComponent
export const CLAVE_PARTIDO = ['stock', 'vehiculo-partido'] as const
export const claveDelVehiculo = (caso: string) => [...CLAVE_PARTIDO, 'vehiculo', caso] as const

export const fetchPiezasDelVehiculo = (caso: string) =>
  apiRequest(`/stock/vehiculos/${enc(caso)}/piezas`, { schema: vehiculoPartidoSchema })

/** Las partes guardadas, de la más vieja a la más nueva: así ve el depósito los vehículos partidos. */
export const fetchPartesGuardadas = (page: number) =>
  apiPage(`/stock/estructuras${queryString({ page })}`, { itemSchema: estructuraSchema })

/** Lo que no se marca para la cabina queda en el chasis. */
export const partirVehiculo = (caso: string, piezasDeCabina: readonly string[]) =>
  apiRequest(`/stock/vehiculos/${enc(caso)}/particion`, {
    method: 'POST',
    body: { piezas_de_cabina: piezasDeCabina },
    schema: vehiculoPartidoSchema,
  })

/** Un sector del predio o un lugar del depósito: uno solo. */
export type LugarDeLaParte = { sector: string } | { estanteria: string }

/** `uuid` nace en el equipo: un reenvío sin señal no la ubica dos veces. */
export const ubicarParte = (estructura: string, lugar: LugarDeLaParte, uuid: string) =>
  apiRequest(`/stock/estructuras/${enc(estructura)}/ubicacion`, {
    method: 'POST',
    body: { ...lugar, uuid },
    schema: estructuraSchema,
  })

export const cambiarGrupo = (pieza: string, grupo: TipoDeParte) =>
  apiRequest(`/stock/piezas/${enc(pieza)}/grupo`, {
    method: 'PUT',
    body: { grupo },
    schema: z.object({ uuid: z.string(), grupo: tipoSchema }),
  })
