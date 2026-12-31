import type { Route } from '@playwright/test'
import { FICHA } from './faltantesSimulados'
import { responder } from './mockApi'
import { campo, DESARMADOR, formulario, PIEZAS, VEHICULO, type OrdenSimulada } from './ordenesDatos'
import { LIMITE, pedidoSimulado } from './pedidoSimulado'
import { dato, lista } from './respuestas'

type Mandados = { clave: string; body: unknown }[]
type Manejador = (route: Route, body: unknown) => Promise<void>

export interface Mundo {
  ordenes?: OrdenSimulada[]
  /** Marcas de «cliente esperando» que el vendedor ya tiene usadas, de un límite de 3. */
  usadas?: number
  /** Por qué el vehículo no se puede desarmar. */
  bloqueo?: string | null
  /** Qué le deja hacer el servidor a quien abre el pedido. */
  puede?: { consultar: boolean; pedir: boolean }
  /** Lo que ya hay en el depósito igual o equivalente al capot. */
  stockDelCapot?: Record<string, unknown> | null
  /** El vehículo está partido y el capot sigue puesto en la cabina. */
  capotEnLaCabina?: boolean
  /** Entre que se abrió el pedido y se mandó, marcaron el vehículo listo para compactar. */
  paraCompactar?: boolean
}

const MOTIVOS: Record<string, [etiqueta: string, corrige: boolean]> = {
  rota: ['La pieza estaba rota', true],
  no_era: ['No era la pieza pedida', false],
  no_esta: ['No está en el vehículo', true],
  otro: ['Otro motivo', false],
}
const paraPedir = (cual: keyof typeof PIEZAS, cambios: Record<string, unknown> = {}) => ({
  ...PIEZAS[cual],
  area: 'exterior',
  area_etiqueta: 'Desarme de exterior',
  parte: null,
  donde_esta: 'Parque Industrial · D-2',
  se_desarma_ahi: true,
  a_confirmar: false,
  con_documentacion: false,
  necesita_autorizacion: false,
  ya_pedida: false,
  ajuste_pendiente: false,
  pedible: true,
  motivo_no_pedible: null,
  stock_existente: null,
  ...cambios,
})

/**
 * Las órdenes de desarme del servidor, simuladas con sus reglas: el límite de «cliente esperando», el trámite sin
 * finalizar que espera autorización, tomar, marcar lista, rechazar con su ajuste de stock y reasignar.
 */
export function ordenesSimuladas(mandados: Mandados, mundo: Mundo = {}): Record<string, Manejador> {
  const ordenes = mundo.ordenes ?? []
  const { vehiculo: delVehiculo, ...ficha } = FICHA
  const manejadores: Record<string, Manejador> = {
    'GET /stock/piezas/pieza-1': dato({
      ...ficha,
      nombre: 'Capot',
      situacion: 'puesta',
      vehiculo: { ...delVehiculo, uuid: VEHICULO.caso_uuid },
    }),
    'GET /ordenes/pedido/opciones': (route) => {
      const { donde_esta, ...vehiculo } = VEHICULO
      return dato({
        vehiculo,
        donde_esta,
        ubicacion: 'Parque Industrial',
        bloqueo: mundo.bloqueo ?? null,
        puede: mundo.puede ?? { consultar: true, pedir: true },
        piezas: [
          paraPedir('capot', {
            stock_existente: mundo.stockDelCapot ?? null,
            ...(mundo.capotEnLaCabina === true
              ? { parte: 'cabina', donde_esta: 'Centro · Al fondo' }
              : {}),
          }),
          paraPedir('motor', {
            area: 'interior',
            area_etiqueta: 'Desarme de interior',
            con_documentacion: true,
            necesita_autorizacion: true,
          }),
        ],
        cliente_esperando: { usadas: mundo.usadas ?? 0, limite: LIMITE },
        sucursales_retiro: [
          { uuid: 'suc-centro', nombre: 'Centro' },
          { uuid: 'suc-ruta', nombre: 'Ruta' },
        ],
        sucursal_retiro_uuid: 'suc-centro',
        personas: [DESARMADOR],
      })(route)
    },
    'POST /ordenes': pedidoSimulado(mandados, ordenes, mundo),
    'GET /ordenes/trabajo-del-dia': (route) => {
      const abiertas = ordenes.filter((o) => o.estado === 'pedida' || o.estado === 'en_desarme')
      return dato({
        consultas: [],
        ordenes: abiertas.filter((o) => o.estado === 'pedida'),
        en_curso: abiertas.filter((o) => o.estado === 'en_desarme'),
        cliente_esperando: abiertas.filter((o) => o.cliente_esperando).length,
        terminadas_hoy: ordenes.filter((o) => o.estado === 'lista').length,
      })(route)
    },
    'GET /ordenes': (route) => {
      const filtros = new URL(route.request().url()).searchParams
      const abiertas = filtros.get('estado') === 'abiertas'
      return lista(
        ordenes.filter(
          (o) => o.abierta === abiertas && (filtros.get('demoradas') !== '1' || o.demorada),
        ),
      )(route)
    },
    'GET /ordenes/personas-que-desarman': dato([DESARMADOR]),
    // La orden recién pedida nace con un uuid del equipo.
    'GET /ordenes/:uuid': (route) => {
      const uuid = new URL(route.request().url()).pathname.split('/').pop()
      const una = ordenes.find((o) => o.uuid === uuid)
      return una === undefined
        ? responder(route, 404, { message: 'No encontramos esa orden.' })
        : dato(una)(route)
    },
  }
  for (const una of ordenes) {
    manejadores[`GET /ordenes/${una.uuid}`] = (route) => dato(una)(route)
    const pasar = (
      accion: string,
      cambio: (body: unknown) => [Record<string, unknown>, string],
    ): void => {
      manejadores[`POST /ordenes/${una.uuid}/${accion}`] = (route, body) => {
        const leido = accion === 'rechazar' ? formulario(body, 'motivo', 'comentario') : body
        mandados.push({ clave: `POST /ordenes/${una.uuid}/${accion}`, body: leido })
        const [cambios, message] = cambio(leido)
        Object.assign(una, cambios)
        return responder(route, 200, { data: una, message })
      }
    }
    pasar('tomar', () => [{ estado: 'en_desarme', asignada_a: DESARMADOR }, 'La orden es tuya.'])
    pasar('lista', () => [{ estado: 'lista', abierta: false }, 'Listo. Le avisamos al vendedor.'])
    pasar('reasignar', (body) => {
      const persona = campo(body, 'persona_uuid') === DESARMADOR.uuid ? DESARMADOR : null
      return [
        { dirigida_a: persona },
        persona === null
          ? 'La orden volvió al equipo.'
          : 'Orden reasignada. Le avisamos a quien la recibe.',
      ]
    })
    pasar('rechazar', (leido) => {
      const motivo = String(campo(leido, 'motivo'))
      const [etiqueta, corrige] = MOTIVOS[motivo] ?? ['Otro motivo', false]
      const rechazo = {
        motivo,
        motivo_etiqueta: etiqueta,
        comentario: campo(leido, 'comentario') ?? null,
        foto: null,
        corrige_stock: corrige,
        ajuste: corrige ? 'pendiente' : null,
        ajuste_etiqueta: corrige ? 'Corrige el stock · espera aprobación' : null,
        autorizacion_uuid: corrige ? 'autorizacion-1' : null,
      }
      return [
        { estado: 'rechazada', abierta: false, rechazo },
        'Orden rechazada. Le avisamos al vendedor.',
      ]
    })
  }
  return manejadores
}
