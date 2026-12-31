import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

export const CASO = '33333333-3333-4333-8333-333333333333'
const CHASIS = '44444444-4444-4444-8444-444444444444'
const CABINA = '55555555-5555-4555-8555-555555555555'
export const PUERTA = '66666666-6666-4666-8666-666666666666'
const MOTOR = '77777777-7777-4777-8777-777777777777'

interface Pieza {
  uuid: string
  nombre: string
  situacion: string
  parte: 'chasis' | 'cabina' | null
}

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined

const tramo = (route: Route, desdeElFinal: number) =>
  new URL(route.request().url()).pathname.split('/').at(-desdeElFinal) ?? ''

/** El vehículo partido del servidor, con memoria: una camioneta con dos piezas puestas y una ya en la estantería. */
export function partidoSimulado(mandados: { clave: string; body: unknown }[]) {
  let partido = false
  const lugares: Record<string, string> = { [CHASIS]: 'Sin ubicar', [CABINA]: 'Sin ubicar' }
  const piezas: Pieza[] = [
    { uuid: MOTOR, nombre: 'Motor semiarmado', situacion: 'puesta', parte: null },
    { uuid: PUERTA, nombre: 'Puerta delantera izquierda', situacion: 'puesta', parte: null },
    { uuid: 'pieza-optica', nombre: 'Óptica delantera', situacion: 'en_estanteria', parte: null },
  ]
  const fila = (pieza: Pieza) => ({
    uuid: pieza.uuid,
    nombre: pieza.nombre,
    rp: 99001,
    caso_uuid: CASO,
    vehiculo: 'Volkswagen Amarok 2016',
    con_documentacion: false,
    identificacion: 'RP 99001',
    habilitacion: 'no_aplica',
    paso_tramite: null,
    oblea: null,
    situacion: pieza.situacion,
    recibida: pieza.situacion !== 'puesta',
    donde:
      pieza.parte === null
        ? pieza.situacion === 'puesta'
          ? 'En el vehículo'
          : 'Centro · Estante 7'
        : `${pieza.parte === 'chasis' ? 'Chasis' : 'Cabina'} · ${lugares[pieza.parte === 'chasis' ? CHASIS : CABINA] ?? ''}`,
    estado_conservacion: null,
    observacion: null,
    solo_venta_directa: false,
    fotos: 0,
  })
  const parte = (uuid: string, tipo: 'chasis' | 'cabina') => ({
    uuid,
    tipo,
    estado: 'guardada',
    rp: 99001,
    caso_uuid: CASO,
    vehiculo: 'Volkswagen Amarok 2016',
    ubicacion: lugares[uuid],
    en_deposito: false,
    desde: null,
    piezas_puestas: piezas.filter((pieza) => pieza.parte === tipo).length,
    partido_at: '2026-10-06T10:00:00Z',
  })
  const partes = () => (partido ? [parte(CHASIS, 'chasis'), parte(CABINA, 'cabina')] : [])
  const grupo = (cual: Pieza['parte']) => piezas.filter((p) => p.parte === cual).map(fila)
  const vehiculo = () => ({
    vehiculo: {
      uuid: CASO,
      rp: 99001,
      dominio: 'ZZ999ZZ',
      marca: 'Volkswagen',
      modelo: 'Amarok',
      anio: 2016,
      tipo_vehiculo: 'camioneta',
      ubicacion: partido ? null : 'Zona A · Sector 3',
    },
    partido,
    lleva_cabina: true,
    estructuras: partes(),
    grupos: { sueltas: grupo(null), chasis: grupo('chasis'), cabina: grupo('cabina') },
  })
  return {
    'GET /stock/vehiculos/:uuid/piezas': (route: Route) => dato(vehiculo())(route),
    'GET /stock/estructuras': (route: Route) => lista(partes())(route),
    'POST /stock/vehiculos/:uuid/particion': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST particion', body })
      const deCabina = campo(body, 'piezas_de_cabina')
      const marcadas = Array.isArray(deCabina) ? deCabina : []
      partido = true
      for (const pieza of piezas) {
        if (pieza.situacion === 'puesta') {
          pieza.parte = marcadas.includes(pieza.uuid) ? 'cabina' : 'chasis'
        }
      }
      return responder(route, 200, {
        data: vehiculo(),
        message:
          'El vehículo quedó partido en chasis y cabina: las dos partes conservan su RP y cada una se ubica aparte.',
      })
    },
    'POST /stock/estructuras/:uuid/ubicacion': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST ubicacion', body })
      const uuid = tramo(route, 2)
      lugares[uuid] = campo(body, 'sector') === undefined ? 'Centro · Estante 7' : 'Predio · A-3'
      const esChasis = uuid === CHASIS
      return responder(route, 200, {
        data: parte(uuid, esChasis ? 'chasis' : 'cabina'),
        message: `${esChasis ? 'Chasis' : 'Cabina'}: quedó en ${lugares[uuid] ?? ''}.`,
      })
    },
    'PUT /stock/piezas/:uuid/grupo': (route: Route, body: unknown) => {
      mandados.push({ clave: 'PUT grupo', body })
      const uuid = tramo(route, 2)
      const a = campo(body, 'grupo') === 'cabina' ? 'cabina' : 'chasis'
      for (const pieza of piezas) if (pieza.uuid === uuid) pieza.parte = a
      return responder(route, 200, {
        data: { uuid, grupo: a },
        message: `Quedó anotada en ${a === 'chasis' ? 'el chasis' : 'la cabina'}.`,
      })
    },
    'GET /predio/lugares-libres': dato([
      {
        uuid: 'predio-1',
        nombre: 'Predio',
        sectores: [
          { uuid: 'sector-a3', etiqueta: 'A-3', es_provisorio: false, libres: 2, lleno: false },
        ],
      },
    ]),
    'GET /stock/depositos': dato([
      {
        uuid: 'suc-centro',
        nombre: 'Centro',
        estanterias: [
          {
            uuid: 'est-1',
            nombre: 'Estante 7',
            tipo: 'estanteria',
            capacidad: null,
            ocupadas: 1,
            libres: null,
            activo: true,
          },
        ],
      },
    ]),
  }
}
