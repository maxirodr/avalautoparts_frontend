import { resetCsrfCookie } from '@/shared/api/csrf'
import { jsonResponse } from './renderWithProviders'

export interface LlamadaApi {
  clave: string
  query: URLSearchParams
  body: unknown
}

type Respuesta = (llamada: LlamadaApi) => Response

/** Reemplaza `fetch` por respuestas por `METODO /ruta` (sin `/api/v1`); devuelve lo que se llamó. */
export function stubApi(respuestas: Record<string, Respuesta>): LlamadaApi[] {
  resetCsrfCookie()
  const llamadas: LlamadaApi[] = []
  vi.stubGlobal('fetch', (input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost')
    if (url.pathname.endsWith('/sanctum/csrf-cookie')) {
      return Promise.resolve(new Response(null, { status: 204 }))
    }
    const clave = `${init?.method ?? 'GET'} ${url.pathname.replace(/^.*\/api\/v1/, '')}`
    const body: unknown =
      typeof init?.body === 'string' ? JSON.parse(init.body) : camposDelFormulario(init?.body)
    const llamada = { clave, query: url.searchParams, body }
    llamadas.push(llamada)
    const respuesta = respuestas[clave]
    return Promise.resolve(
      respuesta === undefined
        ? jsonResponse(404, { message: `Sin simular: ${clave}` })
        : respuesta(llamada),
    )
  })
  return llamadas
}

/** Un formulario con archivo, como texto: cada archivo queda con su nombre. */
function camposDelFormulario(body: unknown): Record<string, string> | null {
  if (!(body instanceof FormData)) return null
  const campos: Record<string, string> = {}
  body.forEach((valor, campo) => {
    campos[campo] = typeof valor === 'string' ? valor : valor.name
  })
  return campos
}

export const ok =
  (data: unknown, message: string | null = null) =>
  () =>
    jsonResponse(200, { data, message, errors: null })

export const pagina =
  (data: unknown[], meta = {}) =>
  () =>
    jsonResponse(200, {
      data,
      meta: { current_page: 1, per_page: 25, total: data.length, last_page: 1, ...meta },
    })
