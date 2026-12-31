import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { dato } from './respuestas'

type Mandados = { clave: string; body: unknown }[]

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined

const CATALOGO = [
  { uuid: 'cat-1', nombre: 'Capot', codigo: '001', con_documentacion: true, en_stock: 1 },
  {
    uuid: 'cat-2',
    nombre: 'Butaca delantera izquierda',
    codigo: null,
    con_documentacion: false,
    en_stock: 0,
  },
]

/**
 * El alta de una pieza en el depósito, con las respuestas del servidor: las opciones del vehículo por su RP, el alta
 * (la pieza con documentación que el vehículo ya tiene no se carga otra vez) y la foto que se suma después.
 */
export function altaSimulada(mandados: Mandados) {
  return {
    'GET /stock/deposito/alta/opciones': (route: Route) => {
      const rp = new URL(route.request().url()).searchParams.get('rp')
      if (rp !== '99001') {
        const mensaje = 'No hay un vehículo con ese RP.'
        return responder(route, 422, { message: mensaje, errors: { rp: [mensaje] } })
      }
      return dato({
        caso_uuid: 'caso-1',
        rp: 99001,
        vehiculo: 'Volkswagen Amarok 2016',
        piezas: CATALOGO,
        estados: [
          { valor: 'muy_bueno', etiqueta: 'Muy bueno' },
          { valor: 'bueno', etiqueta: 'Bueno' },
          { valor: 'regular', etiqueta: 'Regular' },
          { valor: 'malo', etiqueta: 'Malo' },
        ],
      })(route)
    },
    'POST /stock/deposito/suc-centro/piezas': (route: Route, body: unknown) => {
      const elegida = CATALOGO.find(({ uuid }) => uuid === campo(body, 'pieza_catalogo'))
      mandados.push({
        clave: 'POST /stock/deposito/suc-centro/piezas',
        body: { ...(typeof body === 'object' ? body : {}), uuid: 'un-uuid' },
      })
      if (elegida === undefined || (elegida.con_documentacion && elegida.en_stock > 0)) {
        return responder(route, 422, {
          message:
            'Ese vehículo ya tiene esa pieza con documentación en el stock: recibila desde su lote.',
          errors: { regla: 'pieza_ya_en_stock' },
        })
      }
      const conEstanteria = campo(body, 'estanteria') !== null
      return responder(route, 201, {
        data: {
          uuid: 'pieza-9',
          nombre: elegida.nombre,
          rp: 99001,
          con_documentacion: elegida.con_documentacion,
          identificacion: 'RP 99001',
          situacion: conEstanteria ? 'en_estanteria' : 'desarmada',
          donde: conEstanteria ? 'Centro · Estante 7' : 'Centro',
        },
        message: 'Pieza dada de alta.',
      })
    },
    'POST /stock/piezas/pieza-9/fotos': (route: Route) => {
      mandados.push({ clave: 'POST /stock/piezas/pieza-9/fotos', body: null })
      return responder(route, 201, { data: { uuid: 'foto-1' }, message: 'Foto guardada.' })
    },
  }
}
