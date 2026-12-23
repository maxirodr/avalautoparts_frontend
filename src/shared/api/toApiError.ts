import {
  ApiError,
  ConfirmationRequiredError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  SessionExpiredError,
  ThrottledError,
  ValidationError,
  type FieldErrors,
} from './apiErrors'
import { errorEnvelopeSchema } from './envelope'

export const CSRF_TOKEN_MISMATCH = 419

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/** Solo las listas de mensajes son errores de campo; `regla`, `detalle`, `version`, no. */
function fieldErrorsFrom(errors: Record<string, unknown>): FieldErrors {
  const fields: Record<string, readonly string[]> = {}
  for (const [field, messages] of Object.entries(errors)) {
    if (isStringList(messages)) fields[field] = messages
  }
  return fields
}

function retryAfterFrom(headers: Headers): number | null {
  const seconds = Number(headers.get('Retry-After'))
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

/** Traduce una respuesta de error a su clase tipada, conservando siempre el mensaje del backend. */
export function toApiError(status: number, payload: unknown, headers: Headers): ApiError {
  const parsed = errorEnvelopeSchema.safeParse(payload)
  const envelope = parsed.success ? parsed.data : {}
  const errors = envelope.errors ?? {}
  const message = envelope.message ?? `Error HTTP ${status}`

  switch (status) {
    case 401:
    case CSRF_TOKEN_MISMATCH:
      return new SessionExpiredError(status, message, 'acceso' in errors ? message : null)
    case 403:
      return new ForbiddenError(status, message)
    case 404:
      return new NotFoundError(status, message)
    case 409:
      if ('confirmacion' in errors) return new ConfirmationRequiredError(status, message)
      return new ConflictError(message, typeof errors.version === 'number' ? errors.version : null)
    case 422:
      return new ValidationError(
        message,
        fieldErrorsFrom(errors),
        typeof errors.regla === 'string' ? errors.regla : null,
      )
    case 429:
      return new ThrottledError(message, retryAfterFrom(headers))
    default:
      return new ApiError(status, message)
  }
}
