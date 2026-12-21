/**
 * Un permiso es un string `modulo.accion` (ej. `casos.ver`) que define el backend.
 * El front NUNCA conoce nombres de rol: los roles se arman desde el panel de permisos.
 */
export type Permission = `${string}.${string}`

export type SessionState =
  | { status: 'loading' }
  /** `motivo`: por qué se cerró la sesión, si el servidor lo explicó. */
  | { status: 'anonymous'; motivo?: string | null }
  | { status: 'authenticated'; permissions: ReadonlySet<Permission> }
