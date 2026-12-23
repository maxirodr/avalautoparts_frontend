import type { Route } from '@playwright/test'
import { perfilVendedor, SUCURSALES, type PerfilE2E } from './fixtures'
import { responder } from './mockApi'

export function perfilReceptor(cambios: Partial<PerfilE2E> = {}): PerfilE2E {
  return {
    ...perfilVendedor(),
    uuid: 'e2e-receptor',
    nombre: 'Receptora Prueba',
    usuario: 'receptora.prueba',
    roles: [{ uuid: 'rol-predio', nombre: 'Predio' }],
    permisos: ['predio.recibir', 'predio.ubicar', 'predio.cambiar_ubicacion'],
    sucursal: SUCURSALES[2] ?? null,
    ...cambios,
  }
}

export const vehiculo = {
  uuid: 'caso-1',
  rp: 99001,
  tipo_caso: 'ipv',
  dominio: 'ZZ999ZZ',
  marca: 'Volkswagen',
  modelo: 'Amarok',
  version: null,
  anio: 2016,
  numero_chasis: null,
  marca_fisica: 'rp',
  apto: true,
  motivo_no_apto: null,
  en_predio: false,
  ubicacion: null,
  recepcion_uuid: null,
  fotos: [],
}
export const piezas = [
  { uuid: 'pieza-1', descripcion: 'Faro derecho', con_documentacion: true },
  { uuid: 'pieza-2', descripcion: 'Paragolpes trasero', con_documentacion: true },
]
const lugares = [
  {
    uuid: 'predio-1',
    nombre: 'Parque Industrial',
    sectores: [
      { uuid: 'sector-1', etiqueta: 'D-1', es_provisorio: false, libres: 0, lleno: true },
      { uuid: 'sector-2', etiqueta: 'D-2', es_provisorio: false, libres: 3, lleno: false },
    ],
  },
]

export interface PredioSimulado {
  haySenal: boolean
  /** `POST` que llegaron al servidor, en orden. */
  llegaron: { ruta: string; body: unknown }[]
  /** Mensaje con el que se rechaza la próxima recepción. */
  rechazo: string | null
  extra: Record<string, (route: Route, body: unknown) => Promise<void>>
}

/** El backend del predio simulado; `haySenal = false` corta todos sus pedidos. */
export function simularPredio(sesion: () => PerfilE2E | null): PredioSimulado {
  const conSenal =
    (atender: (route: Route, body: unknown) => Promise<void>) => (route: Route, body: unknown) =>
      predio.haySenal ? atender(route, body) : route.abort('internetdisconnected')
  const leer = (data: unknown) => conSenal((route) => responder(route, 200, { data }))
  const recibir = conSenal((route, body) => {
    if (predio.rechazo !== null) {
      const message = predio.rechazo
      return responder(route, 422, { message, errors: { regla: ['sector_lleno'] } })
    }
    predio.llegaron.push({ ruta: new URL(route.request().url()).pathname, body })
    return responder(route, 201, { data: {} })
  })
  const predio: PredioSimulado = {
    haySenal: true,
    llegaron: [],
    rechazo: null,
    extra: {
      'GET /identidad/me': conSenal((route) => {
        const perfil = sesion()
        return perfil === null
          ? responder(route, 401, { message: 'Unauthenticated.' })
          : responder(route, 200, { data: perfil })
      }),
      'GET /predio/vehiculos': conSenal((route) => {
        const buscado = new URL(route.request().url()).searchParams.get('buscar')
        return responder(route, 200, { data: buscado === 'ZZ999ZZ' ? [vehiculo] : [] })
      }),
      'GET /predio/vehiculos-esperados': leer([{ ...vehiculo, piezas }]),
      'GET /predio/vehiculos/caso-1/piezas': leer(piezas),
      'GET /predio/lugares-libres': leer(lugares),
      'POST /predio/recepciones': recibir,
      'POST /predio/recepciones/:uuid/fotos': recibir,
      'POST /predio/vehiculos-por-identificar': recibir,
    },
  }
  return predio
}
