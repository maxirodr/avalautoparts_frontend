import { NetworkError, ResponseShapeError, SessionExpiredError } from './apiErrors'
import { API_PREFIX, apiBaseUrl } from './config'
import { ensureCsrfCookie, readXsrfToken, resetCsrfCookie } from './csrf'
import { notifySessionExpired } from './sessionEvents'
import { CSRF_TOKEN_MISMATCH, toApiError } from './toApiError'

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface RequestInput {
  method?: HttpMethod
  body?: unknown
  signal?: AbortSignal | undefined
  headers?: Record<string, string>
}

async function sendOnce(
  path: string,
  { method = 'GET', body, signal, headers: extraHeaders = {} }: RequestInput,
): Promise<Response> {
  const headers = new Headers({
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...extraHeaders,
  })
  if (method !== 'GET') {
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

export async function readJson(response: Response): Promise<unknown> {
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

/**
 * Manda el pedido con la cookie de sesión y el token CSRF (lo renueva una vez si venció).
 * Un error HTTP sale como clase tipada; un 304 vuelve tal cual: no es un error.
 */
export async function send(path: string, input: RequestInput): Promise<Response> {
  let response = await sendOnce(path, input)
  if (response.status === CSRF_TOKEN_MISMATCH && (input.method ?? 'GET') !== 'GET') {
    resetCsrfCookie()
    response = await sendOnce(path, input)
  }
  if (!response.ok && response.status !== 304) {
    const error = toApiError(response.status, await readJson(response), response.headers)
    if (error instanceof SessionExpiredError) notifySessionExpired(error.reason)
    throw error
  }
  return response
}
