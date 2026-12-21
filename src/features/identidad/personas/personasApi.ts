import { z } from 'zod'
import { apiPage, apiRequest } from '@/shared/api/httpClient'
import { queryString } from '@/shared/api/queryString'

const referencia = z.object({ uuid: z.string(), nombre: z.string() })

export const personaSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  usuario: z.string(),
  email: z.string().nullable(),
  area: referencia.nullable(),
  roles: z.array(referencia),
  /** La principal primero; vacío = trabaja en todas. */
  sucursales: z.array(referencia),
  ultimo_acceso_at: z.string().nullable(),
  activo: z.boolean(),
  editable: z.boolean(),
})
export type Persona = z.infer<typeof personaSchema>

const ajusteSchema = z.object({
  clave: z.string(),
  descripcion: z.string(),
  efecto: z.enum(['concede', 'quita']),
  motivo: z.string().nullable(),
  otorgado_por: z.string().nullable(),
  fecha: z.string().nullable(),
  editable: z.boolean(),
})
export type Ajuste = z.infer<typeof ajusteSchema>
export type EfectoDeAjuste = Ajuste['efecto']

const fichaSchema = personaSchema.extend({
  ajustes: z.array(ajusteSchema),
  permisos: z.array(z.string()),
  administra_areas: z.array(referencia),
})
export type FichaDePersona = z.infer<typeof fichaSchema>

const resumenSchema = z.object({
  con_acceso: z.number(),
  sin_acceso: z.number(),
  todas: z.number(),
  por_sucursal: z.array(referencia.extend({ personas: z.number() })),
})

const opcionesSchema = z.object({
  areas: z.array(referencia.extend({ asignable: z.boolean() })),
  roles: z.array(referencia.extend({ activo: z.boolean(), asignable: z.boolean() })),
  sucursales: z.array(referencia),
  permisos: z.array(
    z.object({
      clave: z.string(),
      descripcion: z.string(),
      area: z.string(),
      protegido: z.boolean(),
      ajustable: z.boolean(),
    }),
  ),
  es_administrador_general: z.boolean(),
})
export type OpcionesDePersonas = z.infer<typeof opcionesSchema>

export interface FiltrosDePersonas {
  estado?: string
  sucursal?: string
  buscar?: string
  page?: number
  per_page?: number
}

const RAIZ = '/identidad/usuarios'
const ruta = (uuid: string) => `${RAIZ}/${encodeURIComponent(uuid)}`

export const fetchPersonas = (filtros: FiltrosDePersonas) =>
  apiPage(`${RAIZ}${queryString({ ...filtros })}`, { itemSchema: personaSchema })

export const fetchResumen = () => apiRequest(`${RAIZ}/resumen`, { schema: resumenSchema })
export const fetchOpciones = () => apiRequest(`${RAIZ}/opciones`, { schema: opcionesSchema })
export const fetchFicha = (uuid: string) => apiRequest(ruta(uuid), { schema: fichaSchema })

export interface PersonaNueva {
  nombre: string
  usuario: string
  email: string
  area: string | null
  roles: string[]
  sucursales: string[]
}

export const crearPersona = (persona: PersonaNueva) =>
  apiRequest(RAIZ, { method: 'POST', body: persona, schema: fichaSchema })

export type CambiosDePersona = Partial<Omit<PersonaNueva, 'roles'>> & { activo?: boolean }

export const editarPersona = (uuid: string, cambios: CambiosDePersona) =>
  apiRequest(ruta(uuid), { method: 'PATCH', body: cambios, schema: fichaSchema })

/** Manda la lista completa de roles que quedan. */
export const cambiarRoles = (uuid: string, roles: string[]) =>
  apiRequest(`${ruta(uuid)}/roles`, { method: 'PUT', body: { roles }, schema: fichaSchema })

export interface AjusteNuevo {
  clave: string
  efecto: EfectoDeAjuste
  motivo: string
}

export const guardarAjuste = (uuid: string, { clave, efecto, motivo }: AjusteNuevo) =>
  apiRequest(`${ruta(uuid)}/ajustes/${encodeURIComponent(clave)}`, {
    method: 'PUT',
    body: { efecto, motivo },
    schema: fichaSchema,
  })

export const borrarAjuste = (uuid: string, clave: string) =>
  apiRequest(`${ruta(uuid)}/ajustes/${encodeURIComponent(clave)}`, {
    method: 'DELETE',
    schema: fichaSchema,
  })
