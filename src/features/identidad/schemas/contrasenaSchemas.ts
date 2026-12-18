import { z } from 'zod'

/** Mismo mínimo que el FormRequest del backend. */
export const MIN_PASSWORD = 10

const nuevaContrasena = z
  .string()
  .min(MIN_PASSWORD, `La contraseña nueva tiene que tener al menos ${MIN_PASSWORD} caracteres.`)

function coinciden(values: { password: string; password_confirmation: string }): boolean {
  return values.password === values.password_confirmation
}

const noCoinciden = {
  message: 'Las dos contraseñas no coinciden.',
  path: ['password_confirmation'],
}

export const olvidoSchema = z.object({
  email: z.email('Revisá el correo: no tiene la forma nombre@dominio.').max(190),
})

export const restablecerSchema = z
  .object({ password: nuevaContrasena, password_confirmation: z.string() })
  .refine(coinciden, noCoinciden)

export const cambiarContrasenaSchema = z
  .object({
    actual: z.string().min(1, 'Escribí tu contraseña actual.'),
    password: nuevaContrasena,
    password_confirmation: z.string(),
  })
  .refine(coinciden, noCoinciden)

export const confirmarConContrasenaSchema = z.object({
  password: z.string().min(1, 'Escribí tu contraseña para confirmar.'),
})

export type OlvidoValues = z.infer<typeof olvidoSchema>
export type RestablecerValues = z.infer<typeof restablecerSchema>
export type CambiarContrasenaValues = z.infer<typeof cambiarContrasenaSchema>
export type ConfirmarConContrasenaValues = z.infer<typeof confirmarConContrasenaSchema>
