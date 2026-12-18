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

/** 422: errores de validación por campo, listos para pasarlos al formulario. */
export class ValidationError extends ApiError {
  override readonly name = 'ValidationError'
  readonly fieldErrors: FieldErrors

  constructor(message: string, fieldErrors: FieldErrors) {
    super(422, message)
    this.fieldErrors = fieldErrors
  }
}

/** 401 (o 419 persistente): la sesión venció o nunca existió. */
export class SessionExpiredError extends ApiError {
  override readonly name = 'SessionExpiredError'
}

/** 403: la sesión es válida pero el usuario no tiene el permiso. */
export class ForbiddenError extends ApiError {
  override readonly name = 'ForbiddenError'
}

/** La respuesta llegó pero no tiene la forma esperada: es un bug de contrato, no del usuario. */
export class ResponseShapeError extends ApiError {
  override readonly name = 'ResponseShapeError'
}

/** No hubo respuesta (sin señal, backend caído). Es reintentable. */
export class NetworkError extends Error {
  override readonly name = 'NetworkError'
}
