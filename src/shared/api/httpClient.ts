import type { z } from 'zod'
import {
  ApiError,
  ForbiddenError,
  NetworkError,
  ResponseShapeError,
  SessionExpiredError,
  ValidationError,
} from './apiErrors'
import { API_PREFIX, apiBaseUrl } from './config'
import { ensureCsrfCookie, readXsrfToken, resetCsrfCookie } from './csrf'
import { errorEnvelopeSchema, successEnvelopeSchema, type ApiSuccess } from './envelope'
import { notifySessionExpired } from './sessionEvents'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface ApiRequestOptions<TData> {
  /** Esquema de `data`. Para respuestas 204 usar `z.null()`. */
  schema: z.ZodType<TData>
  method?: HttpMethod
  body?: unknown
  signal?: AbortSignal
}

const CSRF_TOKEN_MISMATCH = 419

function isMutation(method: HttpMethod): boolean {
  return method !== 'GET'
}

async function send(path: string, method: HttpMethod, body: unknown, signal?: AbortSignal) {
  const headers = new Headers({ Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' })
  if (isMutation(method)) {
    await ensureCsrfCookie()
    const xsrfToken = readXsrfToken()
    if (xsrfToken !== null) headers.set('X-XSRF-TOKEN', xsrfToken)
  }
  const isFormData = body instanceof FormData
  if (body !== undefined && !isFormData) headers.set('Content-Type', 'application/json')

  try {
    return await fetch(`${apiBaseUrl}${API_PREFIX}${path}`, {
      method,
      headers,
      credentials: 'include',
      ...(signal === undefined ? {} : { signal }),
      ...(body === undefined ? {} : { body: isFormData ? body : JSON.stringify(body) }),
    })
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new NetworkError('No hay conexión con el servidor. Revisá la señal y reintentá.', {
      cause: error,
    })
  }
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return { data: null }
  const text = await response.text()
  if (text === '') return {}
  try {
    return JSON.parse(text)
  } catch (error: unknown) {
    throw new ResponseShapeError(response.status, 'El servidor respondió algo que no es JSON.', {
      cause: error,
    })
  }
}

function toApiError(status: number, payload: unknown): ApiError {
  const parsed = errorEnvelopeSchema.safeParse(payload)
  const envelope = parsed.success ? parsed.data : {}
  const message = envelope.message ?? `Error HTTP ${status}`

  switch (status) {
    case 401:
    case CSRF_TOKEN_MISMATCH:
      return new SessionExpiredError(status, message)
    case 403:
      return new ForbiddenError(status, message)
    case 422:
      return new ValidationError(message, envelope.errors ?? {})
    default:
      return new ApiError(status, message)
  }
}

/**
 * Único punto de salida hacia la API `/api/v1`. Valida la respuesta con zod en el borde
 * y traduce los errores HTTP a clases tipadas (ver `apiErrors.ts`).
 */
export async function apiRequest<TData>(
  path: string,
  { schema, method = 'GET', body, signal }: ApiRequestOptions<TData>,
): Promise<ApiSuccess<TData>> {
  let response = await send(path, method, body, signal)

  if (response.status === CSRF_TOKEN_MISMATCH && isMutation(method)) {
    resetCsrfCookie()
    response = await send(path, method, body, signal)
  }

  const payload = await readJson(response)

  if (!response.ok) {
    const error = toApiError(response.status, payload)
    if (error instanceof SessionExpiredError) notifySessionExpired()
    throw error
  }

  const parsed = successEnvelopeSchema(schema).safeParse(payload)
  if (!parsed.success) {
    throw new ResponseShapeError(
      response.status,
      `La respuesta de ${method} ${path} no tiene la forma esperada.`,
      { cause: parsed.error },
    )
  }
  return { data: parsed.data.data, message: parsed.data.message ?? null }
}
