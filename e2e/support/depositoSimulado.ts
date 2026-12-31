import type { Route } from '@playwright/test'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

type Manejadores = Record<string, (route: Route, body: unknown) => Promise<void>>

/** Una pieza como la ve el depósito; los números de oblea son inventados. */
function pieza(uuid: string, nombre: string, oblea: string, recibida = false) {
  return {
    uuid,
    nombre,
    rp: 99001,
    caso_uuid: 'caso-1',
    vehiculo: 'Volkswagen Amarok 2016',
    con_documentacion: true,
    identificacion: oblea,
    habilitacion: 'autorizada',
    paso_tramite: 'Finalizado',
    oblea: { numero: oblea, pegada: false, perdida: false, se_puede_pegar: true },
    situacion: 'desarmada',
    recibida,
    donde: recibida ? 'Centro' : 'Ruta',
    estado_conservacion: null,
    observacion: null,
    solo_venta_directa: false,
    fotos: 0,
    ubicada: false,
  }
}

const DEPOSITO = {
  uuid: 'suc-centro',
  nombre: 'Centro',
  estanterias: [
    {
      uuid: 'est-1',
      nombre: 'Estante 7',
      tipo: 'estanteria',
      capacidad: 1,
      ocupadas: 1,
      libres: 0,
      activo: true,
    },
  ],
}

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined

/**
 * El depósito del servidor, simulado con sus mismas respuestas: recibir, pegar la oblea que le toca
 * a cada pieza (otra no la toma), ubicar y marcar la oblea perdida. `mandados` junta lo que se pidió.
 */
export function depositoSimulado(
  mandados: { clave: string; body: unknown }[],
  yaRecibidas = false,
) {
  const piezas = [
    pieza('pieza-1', 'Óptica delantera izquierda', 'ZZ00000011', yaRecibidas),
    pieza('pieza-2', 'Capot', 'ZZ00000012', yaRecibidas),
  ]
  const anotar = (route: Route, body: unknown) => {
    const ruta = new URL(route.request().url()).pathname.replace(/^.*\/api\/v1/, '')
    mandados.push({ clave: `POST ${ruta}`, body })
  }
  const manejadores: Manejadores = {
    'GET /stock/depositos': dato([DEPOSITO]),
    'GET /stock/deposito/sueltas': (route) =>
      lista(piezas.filter(({ recibida }) => !recibida))(route),
    'GET /stock/deposito/suc-centro/por-ubicar': (route) =>
      lista(piezas.filter(({ recibida, ubicada }) => recibida && !ubicada))(route),
    'POST /stock/deposito/suc-centro/recepciones': (route, body) => {
      anotar(route, body)
      const pedidas = campo(body, 'piezas')
      const recibidas = piezas.filter(
        ({ uuid, recibida }) => !recibida && Array.isArray(pedidas) && pedidas.includes(uuid),
      )
      for (const una of recibidas) Object.assign(una, { recibida: true, donde: 'Centro' })
      const n = recibidas.length
      return responder(route, 200, {
        data: { recibidas: n },
        message: n === 1 ? 'Pieza recibida.' : `Piezas recibidas: ${String(n)}.`,
      })
    },
  }
  for (const una of piezas) {
    const base = `POST /stock/piezas/${una.uuid}`
    manejadores[`${base}/oblea`] = (route, body) => {
      anotar(route, { codigo: campo(body, 'codigo') })
      if (campo(body, 'codigo') !== una.oblea.numero) {
        return responder(route, 422, {
          message: `Esa oblea no es la que el ente le asignó a esta pieza: la suya es la ${una.oblea.numero}. No se pega.`,
          errors: { regla: 'oblea_no_es_de_la_pieza' },
        })
      }
      una.oblea.pegada = true
      const data = { numero: una.oblea.numero, pegada: true }
      return responder(route, 200, { data, message: 'Oblea pegada.' })
    }
    manejadores[`${base}/ubicacion`] = (route, body) => {
      anotar(route, body)
      una.ubicada = true
      const data = { uuid: una.uuid, estanteria: 'Estante 7' }
      return responder(route, 200, { data, message: 'Quedó en Estante 7.' })
    }
    manejadores[`${base}/oblea/perdida`] = (route, body) => {
      anotar(route, body)
      Object.assign(una.oblea, { perdida: true, se_puede_pegar: false })
      una.solo_venta_directa = true
      return responder(route, 200, {
        data: { uuid: una.uuid },
        message: 'Quedó registrada: la pieza queda solo para venta directa.',
      })
    }
  }
  return manejadores
}
