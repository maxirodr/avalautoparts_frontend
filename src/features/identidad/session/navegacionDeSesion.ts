import { z } from 'zod'

/** Rutas propias de Identidad (relativas al basename del router: nunca se arma la URL a mano). */
export const RUTA_ENTRAR = '/entrar'
export const RUTA_OLVIDE = '/olvide-mi-contrasena'
export const RUTA_RECUPERAR = '/recuperar-contrasena'
export const RUTA_MI_CUENTA = '/mi-cuenta'
export const RUTA_INICIO = '/'
export const RUTA_PERMISOS = '/permisos'
export const RUTA_USUARIOS = '/usuarios'
export const RUTA_ACTIVIDAD = '/actividad'
export const RUTA_HORARIOS = '/horarios-de-acceso'
export const RUTA_AUTORIZACIONES = '/autorizaciones'
export const rutaDeAutorizacion = (uuid: string) =>
  `${RUTA_AUTORIZACIONES}/${encodeURIComponent(uuid)}`
export const rutaDePersona = (uuid: string) => `${RUTA_USUARIOS}/${encodeURIComponent(uuid)}`

/** Lo que viaja en `location.state` hacia la pantalla de entrar. */
export const estadoDeEntradaSchema = z.object({
  /** A dónde iba la persona cuando se le pidió entrar. */
  desde: z.string().startsWith('/').optional(),
  /** Viene de "Cerrar sesión": no se la devuelve a la pantalla anterior. */
  saliendo: z.boolean().optional(),
  /** Borradores que no se pudieron subir al cerrar sesión (quedan en este equipo). */
  borradoresSinSubir: z.number().optional(),
})

export type EstadoDeEntrada = z.infer<typeof estadoDeEntradaSchema>

export function leerEstadoDeEntrada(state: unknown): EstadoDeEntrada {
  const parsed = estadoDeEntradaSchema.safeParse(state)
  return parsed.success ? parsed.data : {}
}
