import { z } from 'zod'

/** Forma del login (obligatorios); si las credenciales sirven lo decide el backend. */
export const loginSchema = z.object({
  usuario: z.string().trim().min(1, 'Escribí tu usuario.').max(190),
  password: z.string().min(1, 'Escribí tu contraseña.').max(255),
  sucursal: z.string().min(1, 'Elegí la sucursal en la que estás trabajando.'),
})

export type LoginValues = z.infer<typeof loginSchema>
