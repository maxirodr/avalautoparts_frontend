import { NetworkError } from './apiErrors'
import { apiBaseUrl } from './config'

const XSRF_COOKIE = 'XSRF-TOKEN'

let csrfCookieRequest: Promise<void> | null = null

export function readXsrfToken(): string | null {
  const prefix = `${XSRF_COOKIE}=`
  const entry = document.cookie.split('; ').find((cookie) => cookie.startsWith(prefix))
  return entry === undefined ? null : decodeURIComponent(entry.slice(prefix.length))
}

/** Pide la cookie CSRF de Sanctum una sola vez por carga de la app (o tras un 419). */
export function ensureCsrfCookie(): Promise<void> {
  csrfCookieRequest ??= fetch(`${apiBaseUrl}/sanctum/csrf-cookie`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  }).then(
    (response) => {
      if (!response.ok) {
        csrfCookieRequest = null
        throw new NetworkError(`No se pudo iniciar la sesión segura (HTTP ${response.status}).`)
      }
    },
    (error: unknown) => {
      csrfCookieRequest = null
      throw new NetworkError('No se pudo iniciar la sesión segura.', { cause: error })
    },
  )
  return csrfCookieRequest
}

export function resetCsrfCookie(): void {
  csrfCookieRequest = null
}
