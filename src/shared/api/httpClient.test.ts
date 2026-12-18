import { z } from 'zod'
import { ForbiddenError, SessionExpiredError, ValidationError } from './apiErrors'
import { resetCsrfCookie } from './csrf'
import { apiRequest } from './httpClient'
import { onSessionExpired } from './sessionEvents'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  resetCsrfCookie()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  document.cookie = 'XSRF-TOKEN=token%3Dcodificado; path=/'
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const itemSchema = z.object({ id: z.number(), nombre: z.string() })

describe('apiRequest', () => {
  it('devuelve data validada del sobre { data, message }', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { data: { id: 1, nombre: 'Prueba' } }))

    const result = await apiRequest('/items/1', { schema: itemSchema })

    expect(result).toEqual({ data: { id: 1, nombre: 'Prueba' }, message: null })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('/api/v1/items/1')
    expect(init?.credentials).toBe('include')
  })

  it('pide la cookie CSRF antes de la primera mutación y manda X-XSRF-TOKEN', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(201, { data: { id: 2, nombre: 'Nuevo' } }))
      .mockResolvedValueOnce(jsonResponse(201, { data: { id: 3, nombre: 'Otro' } }))

    await apiRequest('/items', { method: 'POST', body: { nombre: 'Nuevo' }, schema: itemSchema })
    await apiRequest('/items', { method: 'POST', body: { nombre: 'Otro' }, schema: itemSchema })

    const urls = fetchMock.mock.calls.map(([url]) => url)
    expect(urls).toEqual(['/sanctum/csrf-cookie', '/api/v1/items', '/api/v1/items'])
    const headers = new Headers(fetchMock.mock.calls[1]?.[1]?.headers)
    expect(headers.get('X-XSRF-TOKEN')).toBe('token=codificado')
  })

  it('convierte un 422 en ValidationError con los errores por campo', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(
      jsonResponse(422, {
        message: 'El dominio es obligatorio.',
        errors: { dominio: ['El dominio es obligatorio.'] },
      }),
    )

    const error = await apiRequest('/items', {
      method: 'POST',
      body: {},
      schema: itemSchema,
    }).catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ValidationError)
    expect(error).toMatchObject({
      status: 422,
      message: 'El dominio es obligatorio.',
      fieldErrors: { dominio: ['El dominio es obligatorio.'] },
    })
  })

  it('convierte un 403 en ForbiddenError conservando el mensaje del backend', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(403, { message: 'No tenés permiso.' }))

    const request = apiRequest('/items/1', { schema: itemSchema })

    await expect(request).rejects.toBeInstanceOf(ForbiddenError)
    await expect(request).rejects.toThrow('No tenés permiso.')
  })

  it('convierte un 401 en SessionExpiredError y avisa a los suscriptos', async () => {
    const listener = vi.fn()
    const unsubscribe = onSessionExpired(listener)
    fetchMock.mockResolvedValueOnce(jsonResponse(401, { message: 'Unauthenticated.' }))

    await expect(apiRequest('/items/1', { schema: itemSchema })).rejects.toBeInstanceOf(
      SessionExpiredError,
    )
    expect(listener).toHaveBeenCalledOnce()
    unsubscribe()
  })

  it('rechaza una respuesta 200 que no respeta el esquema', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(200, { data: { id: 'no-es-numero' } }))

    await expect(apiRequest('/items/1', { schema: itemSchema })).rejects.toThrow(
      'no tiene la forma esperada',
    )
  })
})
