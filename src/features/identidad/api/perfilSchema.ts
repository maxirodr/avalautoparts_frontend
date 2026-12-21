import { z } from 'zod'
import type { Permission } from '@/app/permissions/permission'

export const sucursalSchema = z.object({ uuid: z.string(), nombre: z.string() })
export type Sucursal = z.infer<typeof sucursalSchema>

function isPermission(value: string): value is Permission {
  return /^[^.]+\..+$/.test(value)
}

const permissionSchema = z.custom<Permission>(
  (value) => typeof value === 'string' && isPermission(value),
  'Permiso con forma inválida.',
)

/** El usuario autenticado tal como lo devuelve `identidad/me` (y el login). */
export const perfilSchema = z.object({
  uuid: z.string(),
  nombre: z.string(),
  usuario: z.string(),
  email: z.string().nullable(),
  roles: z.array(z.object({ uuid: z.string(), nombre: z.string() })),
  permisos: z.array(permissionSchema),
  sucursal: sucursalSchema.nullable(),
  sucursales: z.array(sucursalSchema),
  turno_vence_at: z.string().nullable(),
  /** Administra a otras personas, por casillero o por área: habilita Usuarios. */
  administra_personas: z.boolean(),
})

export type Perfil = z.infer<typeof perfilSchema>
