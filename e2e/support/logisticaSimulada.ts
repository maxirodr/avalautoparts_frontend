import type { Route } from '@playwright/test'
import { pieza } from './compactacionDatos'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined

const GRUISTA = { uuid: 'e2e-usuario-grua', nombre: 'Gruista Prueba' }
const JEFA = { uuid: 'e2e-usuario-jefa', nombre: 'Jefa Prueba' }
const HACE_UN_RATO = new Date(Date.now() - 20 * 60_000).toISOString()
const DONDE = 'La Loma · T-1'

interface Opciones {
  /** Las lecturas secundarias responden con error: la pantalla tiene que seguir en pie. */
  fallan?: boolean
}

/** Lo que Órdenes y Stock le dan a la pantalla de logística sobre el vehículo `caso-1`, con memoria. */
export function logisticaSimulada(
  mandados: { clave: string; body: unknown }[],
  { fallan = false }: Opciones = {},
) {
  let mandado = false
  let compactacion: string | null = null
  const vehiculo = () => ({
    caso_uuid: 'caso-1',
    rp: 4012,
    partido: false,
    desarme: { cargadas: 20, le_quedan: 8, ya_salieron: 12, porcentaje: 60 },
    ordenes_abiertas: 2,
    unidades: [
      {
        parte: null,
        estructura_uuid: null,
        donde_esta: DONDE,
        se_desarma_el_interior_ahi: false,
        pedidos_a_las_gruas: mandado
          ? [
              {
                uuid: 'pedido-1',
                estado: 'tomado',
                estado_etiqueta: 'Tomado',
                area: 'interior',
                area_etiqueta: 'Desarme de interior',
                responsable: GRUISTA,
                pedido_at: HACE_UN_RATO,
                tomado_at: HACE_UN_RATO,
              },
            ]
          : [],
        envio_a_desarme: mandado
          ? {
              uuid: 'envio-1',
              estado: 'pendiente',
              estado_etiqueta: 'Esperando que lo lleven',
              mandado_por: JEFA,
              mandado_at: HACE_UN_RATO,
              nota: null,
            }
          : null,
        compactacion,
        se_puede_mandar_a_desarmar: !mandado && compactacion === null,
      },
    ],
  })
  const caido = (route: Route) => responder(route, 500, { message: 'El servidor no respondió.' })
  const marca = (motivo: string) => ({
    uuid: 'compactacion-1',
    estado: 'marcada',
    via: 'logistica',
    motivo,
    autorizacion_uuid: null,
    motivo_no_autorizada: null,
    marcada_at: '2026-12-31T10:00:00-03:00',
    retirado_at: null,
    ocupa_su_lugar: true,
  })
  return {
    'GET /ordenes/logistica/vehiculos': (route: Route) =>
      fallan ? caido(route) : dato([vehiculo()])(route),
    'GET /ordenes/mas-desarmados': (route: Route) =>
      fallan
        ? caido(route)
        : lista([
            {
              vehiculo: {
                caso_uuid: 'caso-9',
                rp: 4099,
                marca: 'Marca Ficticia',
                modelo: 'Modelo Nueve',
                anio: 2011,
                donde_esta: 'La Loma · T-9',
                ubicacion: 'La Loma',
              },
              piezas: {
                total: 30,
                puestas: 2,
                desarmadas: 28,
                en_deposito: 20,
                entregadas: 8,
                dadas_de_baja: 0,
              },
              porcentaje_desarmado: 93,
              ordenes_abiertas: 0,
            },
          ])(route),
    'POST /ordenes/logistica/vehiculos/caso-1/desarme-interior': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST desarme-interior', body })
      mandado = true
      return responder(route, 200, {
        data: vehiculo(),
        message:
          'Quedó mandado al desarme de interior. Se generó el pedido a las grúas para llevarlo.',
      })
    },
    'GET /stock/compactaciones/vehiculos/caso-1': dato({
      dado_de_baja: true,
      partido: false,
      a_compactar: [
        {
          caso_uuid: 'caso-1',
          rp: 4012,
          dominio: 'ZZ999ZZ',
          vehiculo: 'Marca Ficticia Modelo Uno 2019',
          parte: null,
          estructura_uuid: null,
          donde_esta: DONDE,
          piezas: {
            cargadas: 20,
            pedidas: 14,
            vendidas: 10,
            en_deposito: 2,
            en_el_vehiculo: 8,
            faltantes: 0,
          },
          controles: {
            dado_de_baja: true,
            tramite_finalizado: true,
            piezas_comprometidas: 0,
            ordenes_abiertas: 0,
            pendientes: [],
            pide_autorizacion: false,
            pide_confirmacion_y_motivo: true,
          },
          compactacion: null,
          sigue_puesto: [
            {
              ...pieza('p-capot', 'Capot', 4012, 'puesta', 'En el vehículo'),
              estado_comercial: 'disponible',
              con_orden_abierta: false,
            },
          ],
        },
      ],
      faltantes: [],
      en_deposito: [],
    }),
    'POST /stock/compactaciones/vehiculos/caso-1': (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST compactar', body })
      compactacion = 'marcada'
      return responder(route, 200, {
        data: marca(String(campo(body, 'motivo'))),
        message: 'Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.',
      })
    },
  }
}
