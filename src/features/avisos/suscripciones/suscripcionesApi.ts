import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const referenciaSchema = z.object({ uuid: z.string(), nombre: z.string() })
const conEstadoSchema = referenciaSchema.extend({ activo: z.boolean() })

const suscripcionSchema = z.object({
  personas: z.array(conEstadoSchema),
  roles: z.array(referenciaSchema),
  permisos: z.array(z.object({ clave: z.string(), descripcion: z.string() })),
})
export type Suscripcion = z.infer<typeof suscripcionSchema>

const opcionesSchema = z.object({
  personas: z.array(conEstadoSchema),
  roles: z.array(conEstadoSchema),
})
export type OpcionesDeSuscripcion = z.infer<typeof opcionesSchema>

export interface EleccionDeSuscripcion {
  personas: string[]
  roles: string[]
  permisos: string[]
}

const ruta = (tipo: string) => `/avisos/suscripciones/${encodeURIComponent(tipo)}`

export const suscripcionQueryKey = (tipo: string) => ['avisos-suscripciones', tipo] as const

export const fetchSuscripcion = (tipo: string) =>
  apiRequest(ruta(tipo), { schema: suscripcionSchema })

export const fetchOpcionesDeSuscripcion = (tipo: string) =>
  apiRequest(`${ruta(tipo)}/opciones`, { schema: opcionesSchema })

export const guardarSuscripcion = (tipo: string, eleccion: EleccionDeSuscripcion) =>
  apiRequest(ruta(tipo), { method: 'PUT', body: eleccion, schema: suscripcionSchema })
