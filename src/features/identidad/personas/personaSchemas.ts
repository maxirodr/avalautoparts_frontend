import { z } from 'zod'

/** Mismos límites que el servidor; que el usuario o el correo no estén repetidos lo dice él. */
export const datosDePersonaSchema = z.object({
  nombre: z.string().trim().min(1, 'Poné el nombre de la persona.').max(120),
  usuario: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Poné el usuario con el que va a entrar.')
    .max(60)
    .regex(
      /^[a-z0-9._-]+$/,
      'El usuario puede tener letras, números, puntos, guiones y guiones bajos, sin espacios.',
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, 'Poné el correo: con él recupera la contraseña y recibe los avisos si los elige.')
    .max(190)
    .pipe(z.email('El correo no es válido.')),
  area: z.string(),
  sucursales: z.array(z.string()),
})

export const personaNuevaSchema = datosDePersonaSchema.extend({ roles: z.array(z.string()) })

export type DatosDePersona = z.infer<typeof datosDePersonaSchema>
export type DatosDePersonaNueva = z.infer<typeof personaNuevaSchema>

export const ajusteSchema = z.object({
  efecto: z.enum(['concede', 'quita']),
  clave: z.string().min(1, 'Elegí el acceso.'),
  motivo: z
    .string()
    .trim()
    .min(3, 'Contá por qué se hace el ajuste: queda registrado.')
    .max(255, 'El motivo puede tener hasta 255 letras.'),
})
