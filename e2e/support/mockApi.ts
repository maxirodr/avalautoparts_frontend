import type { Page, Route } from '@playwright/test'
import { CLAVE_CORRECTA, SUCURSALES, type PerfilE2E } from './fixtures'

/** Estado del backend simulado: cada test arma el suyo. */
export interface ApiSimulada {
  /** `null` = sin sesión (`identidad/me` responde 401). */
  sesion: PerfilE2E | null
  /** El perfil que devuelve el login con la clave correcta. */
  alEntrar: PerfilE2E
  /** Manejadores extra por `METODO /ruta` (sin `/api/v1`), para los módulos. */
  extra?: Record<string, (route: Route, body: unknown) => Promise<void>>
}

export function responder(route: Route, status: number, body: unknown) {
  return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
}

function cuerpo(route: Route): unknown {
  const request = route.request()
  const raw = request.postData()
  // Un archivo viaja como formulario: no es JSON.
  const esJson = request.headers()['content-type']?.includes('json') === true
  return raw === null || !esJson ? raw : JSON.parse(raw)
}

function campo(body: unknown, nombre: string): unknown {
  return typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined
}

/** Simula el backend con `page.route`: los E2E no necesitan un backend levantado. */
export async function simularApi(page: Page, api: ApiSimulada): Promise<void> {
  await page.route('**/sanctum/csrf-cookie', (route) => route.fulfill({ status: 204 }))
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    const ruta = new URL(request.url()).pathname.replace(/^.*\/api\/v1/, '')
    const clave = `${request.method()} ${ruta}`
    const body = cuerpo(route)

    // Lo que nace en el celular trae un uuid distinto cada vez: se simula con `:uuid`.
    const manejador =
      api.extra?.[clave] ??
      api.extra?.[clave.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/, ':uuid')]
    if (manejador !== undefined) return manejador(route, body)

    switch (clave) {
      case 'GET /identidad/sucursales':
        return responder(route, 200, { data: SUCURSALES })
      case 'GET /identidad/me':
        return api.sesion === null
          ? responder(route, 401, { message: 'Unauthenticated.' })
          : responder(route, 200, { data: api.sesion })
      case 'POST /identidad/login': {
        if (campo(body, 'password') !== CLAVE_CORRECTA) {
          const mensaje = 'El usuario o la contraseña no son correctos.'
          return responder(route, 422, { message: mensaje, errors: { usuario: [mensaje] } })
        }
        const sucursal = SUCURSALES.find((item) => item.uuid === campo(body, 'sucursal')) ?? null
        api.sesion = { ...api.alEntrar, sucursal }
        return responder(route, 200, { data: api.sesion, message: 'Bienvenido.' })
      }
      case 'PUT /identidad/sucursal': {
        if (api.sesion === null) return responder(route, 401, { message: 'Unauthenticated.' })
        const sucursal = SUCURSALES.find((item) => item.uuid === campo(body, 'sucursal')) ?? null
        api.sesion = { ...api.sesion, sucursal }
        return responder(route, 200, {
          data: api.sesion,
          message: `Ahora estás trabajando en ${sucursal?.nombre ?? ''}.`,
        })
      }
      case 'GET /identidad/inicio':
        return responder(route, 200, { data: { abre: null, accesos: [], numeros: [] } })
      case 'GET /avisos/resumen':
        return responder(route, 200, { data: { no_leidos: 0, ultimos: [] } })
      case 'GET /avisos/mi-correo':
        return responder(route, 200, { data: { recibir_email: false } })
      case 'POST /identidad/logout':
        api.sesion = null
        return route.fulfill({ status: 204 })
      default:
        return responder(route, 404, { message: `Sin simular: ${clave}` })
    }
  })
}
