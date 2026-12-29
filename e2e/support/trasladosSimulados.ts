import type { Route } from '@playwright/test'
import { estado, type FichaSimulada } from './fichaSimulada'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

const TRANSPORTE = {
  uuid: 'tr-1',
  razon_social: 'Grúas Ficticias',
  cuit: null,
  propio: false,
  emails: [],
  telefono: null,
  direccion: null,
  activo: true,
}
const VEHICULO_QUE_VIAJA = {
  uuid: 'caso-1',
  rp: 4012,
  dominio: 'ZZ999ZZ',
  marca: 'Marca Ficticia',
  modelo: 'Modelo Uno',
  anio: 2019,
  numero_chasis: null,
  numero_motor: null,
  complicado: false,
}
const trasladoSimulado = (salida: string | null = null) => ({
  uuid: 'tl-1',
  numero_orden: 7,
  estado: salida === null ? estado('pedido', 'Pedido') : estado('en_curso', 'En curso'),
  origen: 'ubi-1',
  destino: 'ubi-2',
  emitida_at: '2026-12-21T12:00:00Z',
  comentario: null,
  responsable: null,
  vehiculo: null,
  tramos: [
    {
      uuid: 'tramo-1',
      orden: 1,
      origen: 'ubi-1',
      destino: 'ubi-2',
      batea: null,
      grua_propia: true,
      transporte: null,
      chofer: null,
      costo: null,
      comentario: null,
      salida_at: salida,
      llegada_at: null,
      cancelado_at: null,
    },
  ],
})

/** La logística con un vehículo para mover; se suma a los manejadores de Casos. */
export function manejadoresDeTraslados(
  ficha: FichaSimulada,
  mandados: { clave: string; body: unknown }[],
) {
  return {
    'GET /predio/ubicaciones': dato([
      { uuid: 'ubi-1', nombre: 'La Loma', activo: true },
      { uuid: 'ubi-2', nombre: 'Parque Industrial', activo: true },
    ]),
    'GET /casos/transportes': lista([TRANSPORTE]),
    'GET /casos/logistica/vehiculos': (route: Route) =>
      lista([
        { ...VEHICULO_QUE_VIAJA, posicion: ficha.posicion, apto: true, motivo_no_apto: null },
      ])(route),
    'GET /casos/logistica/lugares-libres': dato([
      { uuid: 'ubi-1', nombre: 'La Loma', tope: 10, ocupados: 4, libres: 6 },
    ]),
    'POST /casos/caso-1/traslados': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST /casos/caso-1/traslados', body })
      const traslado = trasladoSimulado()
      ficha.traslados = [traslado]
      return responder(route, 201, { data: traslado, message: 'Orden de traslado 7 emitida.' })
    },
    'GET /casos/traslados': (route: Route) =>
      lista(ficha.traslados.map((orden) => ({ ...orden, vehiculo: VEHICULO_QUE_VIAJA })))(route),
    'POST /casos/tramos/tramo-1/salida': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST /casos/tramos/tramo-1/salida', body })
      const traslado = trasladoSimulado('2026-12-21T12:00:00Z')
      ficha.traslados = [traslado]
      return responder(route, 200, { data: traslado, message: 'Salida registrada.' })
    },
  }
}
