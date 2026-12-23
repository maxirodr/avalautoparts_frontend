import { z } from 'zod'
import { apiRequest } from '@/shared/api/httpClient'

const rolSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  area: z.string().nullable(),
  fijo: z.boolean(),
  solo_lectura: z.boolean(),
  externo: z.boolean(),
  activo: z.boolean(),
  /** Quien mira puede cambiarle los casilleros, el nombre y el estado. */
  editable: z.boolean(),
  personas: z.number(),
  permisos: z.array(z.string()),
})

const permisoSchema = z.object({
  clave: z.string(),
  modulo: z.string(),
  descripcion: z.string(),
  tipo: z.enum(['lectura', 'escritura']),
  protegido: z.boolean(),
  area: z.string().nullable(),
  editable: z.boolean(),
})

export const matrizSchema = z.object({
  puede_tocar_protegidos: z.boolean(),
  es_administrador_general: z.boolean(),
  /** Quien mira puede cambiar algo; si no (solo consulta), el panel es para mirar. */
  puede_editar: z.boolean(),
  /** Quien mira administra áreas: ve y cambia solo los roles y permisos de las suyas. */
  por_area: z.boolean(),
  roles: z.array(rolSchema),
  permisos: z.array(permisoSchema),
})

export type Matriz = z.infer<typeof matrizSchema>
export type RolDeMatriz = Matriz['roles'][number]
export type PermisoDeMatriz = Matriz['permisos'][number]

export interface ColumnaDeRol {
  uuid: string
  permisos: string[]
}

export const fetchMatriz = () => apiRequest('/identidad/matriz', { schema: matrizSchema })

/** Manda la columna completa de cada rol que cambió (solo los que cambiaron). */
export const guardarMatriz = (roles: ColumnaDeRol[]) =>
  apiRequest('/identidad/matriz', { method: 'PUT', body: { roles }, schema: matrizSchema })

export interface RolNuevo {
  nombre: string
  solo_lectura?: boolean
  externo?: boolean
  /** Dividir: un rol de base. Combinar: varios (el nuevo suma sus permisos). */
  basado_en?: string[]
  /** El área del rol. Quien administra áreas tiene que elegir una de las suyas. */
  area?: string
}

export const crearRol = (rol: RolNuevo) =>
  apiRequest('/identidad/roles', { method: 'POST', body: rol, schema: matrizSchema })

export interface CambiosDeRol {
  nombre?: string
  fijo?: boolean
  activo?: boolean
}

export const editarRol = (uuid: string, cambios: CambiosDeRol) =>
  apiRequest(`/identidad/roles/${encodeURIComponent(uuid)}`, {
    method: 'PATCH',
    body: cambios,
    schema: z.unknown(),
  })

export const borrarRol = (uuid: string) =>
  apiRequest(`/identidad/roles/${encodeURIComponent(uuid)}`, {
    method: 'DELETE',
    schema: z.unknown(),
  })
