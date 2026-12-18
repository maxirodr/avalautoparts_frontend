import { z } from 'zod'

/** Mismos límites que CrearRolRequest / EditarRolRequest. */
const nombre = z
  .string()
  .trim()
  .min(1, 'Poné un nombre al rol.')
  .max(60, 'El nombre puede tener hasta 60 caracteres.')

export const rolNuevoSchema = z.object({
  nombre,
  solo_lectura: z.boolean(),
  externo: z.boolean(),
})

export const rolCombinadoSchema = z.object({
  nombre,
  basado_en: z.array(z.string()).min(1, 'Elegí al menos un rol de base.').max(20),
})

export const rolEditadoSchema = z.object({ nombre, activo: z.boolean(), fijo: z.boolean() })

export type RolNuevoValues = z.infer<typeof rolNuevoSchema>
export type RolCombinadoValues = z.infer<typeof rolCombinadoSchema>
export type RolEditadoValues = z.infer<typeof rolEditadoSchema>
