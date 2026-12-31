import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'
import {
  despachar,
  linea,
  LUGARES,
  PIEZAS,
  remito,
  REMITO_QUE_LLEGA,
  type Remito,
} from './remitosDatos'

type Mandados = { clave: string; body: unknown }[]
type Manejador = (route: Route, body: unknown) => Promise<void>

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined
const textos = (valor: unknown): string[] =>
  Array.isArray(valor) ? valor.filter((uno) => typeof uno === 'string') : []
const regla = (route: Route, nombre: string, message: string) =>
  responder(route, 422, { message, errors: { regla: nombre } })

/**
 * Los remitos internos del servidor, simulados con sus respuestas: se arma, se le cambian las piezas, se descarta
 * o se despacha (ahí toma su número), y en destino se confirma entero. Con `llega`, ya hay uno viajando a Centro.
 */
export function remitosSimulados(mandados: Mandados, llega = false): Record<string, Manejador> {
  const remitos: Remito[] = llega
    ? [despachar(remito(REMITO_QUE_LLEGA, 'suc-ruta', 'suc-centro', PIEZAS.slice(0, 2)), 4)]
    : []
  const elDe = (route: Route) => {
    const [, uuid = ''] = /remitos\/([^/]+)/.exec(new URL(route.request().url()).pathname) ?? []
    return remitos.find((uno) => uno.uuid === uuid)
  }
  const anotar = (route: Route, body: unknown) => {
    const ruta = new URL(route.request().url()).pathname.replace(/^.*\/api\/v1/, '')
    mandados.push({
      clave: `${route.request().method()} ${ruta.replace(/[0-9a-f-]{36}/, ':uuid')}`,
      body: typeof body === 'object' && body !== null ? { ...body, uuid: undefined } : body,
    })
  }
  const conRemito =
    (hacer: (uno: Remito, route: Route, body: unknown) => Promise<void>): Manejador =>
    (route, body) => {
      const uno = elDe(route)
      if (route.request().method() !== 'GET') anotar(route, body)
      return uno === undefined
        ? responder(route, 404, { message: 'No lo encontramos.' })
        : hacer(uno, route, body)
    }
  const elegidas = (body: unknown) =>
    PIEZAS.filter(({ uuid }) => textos(campo(body, 'piezas')).includes(uuid))

  return {
    'GET /stock/remitos/opciones': dato({ ubicaciones: LUGARES }),
    'GET /stock/remitos': (route) => {
      const filtros = new URL(route.request().url()).searchParams
      const lugar = filtros.get('ubicacion')
      const llegan = filtros.get('direccion') === 'llegan'
      const visibles = remitos.filter((uno) => {
        if (lugar === null) return true
        return llegan
          ? uno.destino_uuid === lugar && uno.estado !== 'armado'
          : uno.origen_uuid === lugar
      })
      // La lista trae solo la cabecera: lo demás la pantalla no lo lee.
      return lista(visibles)(route)
    },
    'GET /stock/remitos/piezas-para-mover': (route) => {
      const enRemito = remitos.flatMap(({ lineas }) => lineas.map(({ pieza_uuid }) => pieza_uuid))
      return dato(PIEZAS.filter(({ uuid }) => !enRemito.includes(uuid)))(route)
    },
    'POST /stock/remitos': (route, body) => {
      anotar(route, body)
      const nuevo = remito(
        String(campo(body, 'uuid')),
        String(campo(body, 'origen')),
        String(campo(body, 'destino')),
        elegidas(body),
      )
      remitos.push(nuevo)
      const message = 'Remito armado: queda en preparación hasta que se despache.'
      return responder(route, 201, { data: nuevo, message })
    },
    'GET /stock/remitos/:uuid': conRemito((uno, route) => dato(uno)(route)),
    'PUT /stock/remitos/:uuid/piezas': conRemito((uno, route, body) => {
      Object.assign(uno, { lineas: elegidas(body).map(linea), piezas: elegidas(body).length })
      return responder(route, 200, { data: uno, message: 'Piezas del remito actualizadas.' })
    }),
    'DELETE /stock/remitos/:uuid': conRemito((uno, route) => {
      remitos.splice(remitos.indexOf(uno), 1)
      const message = 'Remito descartado: las piezas siguen donde estaban.'
      return responder(route, 200, { data: { uuid: uno.uuid }, message })
    }),
    'POST /stock/remitos/:uuid/despacho': conRemito((uno, route) => {
      if (uno.lineas.length === 0) return regla(route, 'remito_vacio', 'El remito no tiene piezas.')
      despachar(uno, 1)
      const message = `Remito ${uno.etiqueta} generado: las piezas salieron.`
      return responder(route, 200, { data: uno, message })
    }),
    'POST /stock/remitos/:uuid/recepcion': conRemito((uno, route, body) => {
      const dichas = campo(body, 'lineas')
      const respuestas: unknown[] = Array.isArray(dichas) ? dichas : []
      for (const una of uno.lineas) {
        const dicha = respuestas.find((r) => campo(r, 'pieza') === una.pieza_uuid)
        if (dicha === undefined) {
          const message = 'Confirmá cada pieza del remito: si llegó o no llegó.'
          return regla(route, 'faltan_piezas_por_confirmar', message)
        }
        una.recibida = campo(dicha, 'llego') === true
        const motivo = campo(dicha, 'motivo')
        una.diferencia_motivo = una.recibida || typeof motivo !== 'string' ? null : motivo
      }
      const completo = uno.lineas.every(({ recibida }) => recibida === true)
      Object.assign(uno, {
        estado: completo ? 'recibido' : 'con_diferencias',
        recibe: 'Depósito Prueba',
        recibido_at: '2026-10-06T16:00:00-03:00',
      })
      return responder(route, 200, { data: uno, message: 'Recepción confirmada.' })
    }),
  }
}
