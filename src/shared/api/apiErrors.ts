/** Errores del cliente HTTP. Cada uno conserva el mensaje del backend: nunca se reemplaza por uno genérico. */

export type FieldErrors = Readonly<Record<string, readonly string[]>>

export class ApiError extends Error {
  override readonly name: string = 'ApiError'
  readonly status: number

  constructor(status: number, message: string, options?: ErrorOptions) {
    super(message, options)
    this.status = status
  }
}

/**
 * 422: errores de validación por campo, listos para pasarlos al formulario. Si lo rechazó una
 * regla de negocio, `rule` trae su nombre (`regla`) y `message` el texto para la persona.
 */
export class ValidationError extends ApiError {
  override readonly name = 'ValidationError'
  readonly fieldErrors: FieldErrors
  readonly rule: string | null

  constructor(message: string, fieldErrors: FieldErrors, rule: string | null = null) {
    super(422, message)
    this.fieldErrors = fieldErrors
    this.rule = rule
  }
}

/** 409: otro (otra pestaña, otra persona) guardó primero. `version` es la vigente en el servidor. */
export class ConflictError extends ApiError {
  override readonly name = 'ConflictError'
  readonly version: number | null

  constructor(message: string, version: number | null) {
    super(409, message)
    this.version = version
  }
}

/** 409 que no es un choque: el servidor pregunta antes de seguir. Con el sí se manda `confirmado`. */
export class ConfirmationRequiredError extends ApiError {
  override readonly name = 'ConfirmationRequiredError'
}

/** 429: demasiados intentos seguidos. `retryAfterSeconds` sale del header `Retry-After`. */
export class ThrottledError extends ApiError {
  override readonly name = 'ThrottledError'
  readonly retryAfterSeconds: number | null

  constructor(message: string, retryAfterSeconds: number | null) {
    super(429, message)
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/** 401 (o 419 persistente): la sesión venció o nunca existió. */
export class SessionExpiredError extends ApiError {
  override readonly name = 'SessionExpiredError'
  /** Por qué se cerró, si el servidor lo explica (terminó su horario de acceso). */
  readonly reason: string | null

  constructor(status: number, message: string, reason: string | null = null) {
    super(status, message)
    this.reason = reason
  }
}

/** 403: la sesión es válida pero el usuario no tiene el permiso. */
export class ForbiddenError extends ApiError {
  override readonly name = 'ForbiddenError'
}

/** 404: no existe, o no le toca verlo (lo ajeno responde igual que lo que no existe). */
export class NotFoundError extends ApiError {
  override readonly name = 'NotFoundError'
}

/** La respuesta llegó pero no tiene la forma esperada: es un bug de contrato, no del usuario. */
export class ResponseShapeError extends ApiError {
  override readonly name = 'ResponseShapeError'
}

/** No hubo respuesta (sin señal, backend caído). Es reintentable. */
export class NetworkError extends Error {
  override readonly name = 'NetworkError'
}
