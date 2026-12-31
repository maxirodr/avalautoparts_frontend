import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

const PIEZAS = [
  { id: 1, codigo: '0120', nombre: 'Puerta delantera izquierda' },
  { id: 2, codigo: '0200', nombre: 'Óptica delantera izquierda' },
]
const MODELOS = [
  { marca_id: 10, marca: 'Volkswagen', modelo_id: 22, modelo: 'Amarok' },
  { marca_id: 10, marca: 'Volkswagen', modelo_id: 23, modelo: 'Saveiro' },
]

interface ModeloMandado {
  modelo_id: number
  anio_desde: number
  anio_hasta: number
  nota: string | null
}
interface Mandado {
  uuid?: string
  codigo: string
  pieza_catalogo_id: number
  descripcion: string | null
  modelos: ModeloMandado[]
}

const esMandado = (body: unknown): body is Mandado =>
  typeof body === 'object' && body !== null && 'codigo' in body && 'modelos' in body

function armar(uuid: string, mandado: Mandado) {
  return {
    uuid,
    codigo: mandado.codigo,
    descripcion: mandado.descripcion,
    pieza: PIEZAS.find(({ id }) => id === mandado.pieza_catalogo_id) ?? PIEZAS[0],
    modelos: mandado.modelos.map((modelo) => ({
      ...(MODELOS.find(({ modelo_id }) => modelo_id === modelo.modelo_id) ?? MODELOS[0]),
      ...modelo,
    })),
  }
}

const ultimoTramo = (route: Route) => new URL(route.request().url()).pathname.split('/').pop() ?? ''

/** La tabla de códigos de equivalencia del servidor, con memoria y con sus rechazos. */
export function equivalenciasSimuladas(mandados: { clave: string; body: unknown }[]) {
  let tabla = [
    armar('11111111-1111-4111-8111-111111111111', {
      codigo: 'EQ-PUERTA',
      pieza_catalogo_id: 1,
      descripcion: null,
      modelos: [{ modelo_id: 22, anio_desde: 2010, anio_hasta: 2016, nota: null }],
    }),
  ]
  const guardar = (route: Route, body: unknown, uuid: string, clave: string, mensaje: string) => {
    mandados.push({ clave, body })
    if (!esMandado(body)) return responder(route, 422, { message: 'Faltan datos.' })
    const invertido = body.modelos.findIndex((modelo) => modelo.anio_desde > modelo.anio_hasta)
    if (invertido >= 0) {
      const texto = 'El año «desde» no puede ser mayor que el «hasta».'
      return responder(route, 422, {
        message: texto,
        errors: { regla: 'rango_de_anios_invertido', [`modelos.${invertido}.anio_desde`]: [texto] },
      })
    }
    const nueva = armar(uuid, body)
    tabla = [...tabla.filter((una) => una.uuid !== uuid), nueva]
    return responder(route, clave.startsWith('POST') ? 201 : 200, { data: nueva, message: mensaje })
  }
  return {
    'GET /stock/equivalencias/opciones': dato({ piezas: PIEZAS, modelos: MODELOS }),
    'GET /stock/equivalencias': (route: Route) => {
      const buscar = new URL(route.request().url()).searchParams.get('buscar') ?? ''
      return lista(tabla.filter(({ codigo }) => codigo.startsWith(buscar)))(route)
    },
    'POST /stock/equivalencias': (route: Route, body: unknown) =>
      guardar(
        route,
        body,
        esMandado(body) ? (body.uuid ?? '') : '',
        'POST /stock/equivalencias',
        'Se agregó el código de equivalencia.',
      ),
    'PUT /stock/equivalencias/:uuid': (route: Route, body: unknown) =>
      guardar(
        route,
        body,
        ultimoTramo(route),
        'PUT /stock/equivalencias/:uuid',
        'Se guardó el código de equivalencia.',
      ),
    'DELETE /stock/equivalencias/:uuid': (route: Route) => {
      const uuid = ultimoTramo(route)
      mandados.push({ clave: 'DELETE /stock/equivalencias/:uuid', body: uuid })
      tabla = tabla.filter((una) => una.uuid !== uuid)
      return responder(route, 200, {
        data: { uuid },
        message: 'Se eliminó el código de equivalencia.',
      })
    },
  }
}
