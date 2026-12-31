import type { Route } from '@playwright/test'
import { AUTORIZACION, pieza, unidadesDePrueba, type Marca, type Unidad } from './compactacionDatos'
import { responder } from './mockApi'
import { dato, lista } from './respuestas'

const campo = (body: unknown, nombre: string): unknown =>
  typeof body === 'object' && body !== null ? Reflect.get(body, nombre) : undefined
const tramo = (route: Route, desdeElFinal: number) =>
  new URL(route.request().url()).pathname.split('/').at(-desdeElFinal) ?? ''

/** La compactación del servidor, con memoria: marcar no saca al vehículo de su lugar; el retiro, sí. */
export function compactacionSimulada(mandados: { clave: string; body: unknown }[]) {
  const unidades = unidadesDePrueba()
  const marca = (m: Marca) => ({
    ...m,
    motivo_no_autorizada: null,
    marcada_at: m.estado === 'esperando_autorizacion' ? null : '2026-12-30T10:00:00-03:00',
    retirado_at: m.estado === 'retirada' ? '2026-12-31T09:00:00-03:00' : null,
    ocupa_su_lugar: m.estado !== 'retirada',
  })
  const fila = (u: Unidad) => ({
    caso_uuid: u.caso,
    rp: u.rp,
    dominio: null,
    vehiculo: u.vehiculo,
    parte: u.parte,
    estructura_uuid: u.estructura,
    donde_esta: u.marca?.estado === 'retirada' ? null : u.donde,
    piezas: {
      cargadas: 20,
      pedidas: 6,
      vendidas: 4,
      en_deposito: 3,
      en_el_vehiculo: u.puestas.length,
      faltantes: 1,
    },
    controles: {
      dado_de_baja: true,
      tramite_finalizado: true,
      piezas_comprometidas: u.puestas.filter((p) => p.estado_comercial !== 'disponible').length,
      ordenes_abiertas: u.puestas.filter((p) => p.con_orden_abierta).length,
      pendientes: u.pendientes,
      pide_autorizacion: u.pendientes.length > 0,
      pide_confirmacion_y_motivo: u.puestas.length > 0,
    },
    compactacion: u.marca === null ? null : marca(u.marca),
  })
  const detalle = (caso: string) => {
    const suyas = unidades.filter((u) => u.caso === caso)
    return {
      dado_de_baja: true,
      partido: suyas.some((u) => u.parte !== null),
      a_compactar: suyas.map((u) => ({
        ...fila(u),
        sigue_puesto: u.puestas.map((p) => ({
          ...pieza(p.uuid, p.nombre, u.rp, 'puesta', 'En el vehículo'),
          estado_comercial: p.estado_comercial,
          con_orden_abierta: p.con_orden_abierta,
        })),
      })),
      faltantes: [pieza('p-espejo', 'Espejo derecho', suyas[0]?.rp ?? 0, 'desarmada', 'Ruta')],
      en_deposito: [
        pieza(
          'p-optica',
          'Óptica delantera',
          suyas[0]?.rp ?? 0,
          'en_estanteria',
          'Centro · Estante 7',
        ),
      ],
    }
  }
  const BASE = '/stock/compactaciones'
  return {
    [`GET ${BASE}/candidatos`]: (route: Route) =>
      lista(unidades.filter((u) => u.marca?.estado !== 'retirada').map(fila))(route),
    [`GET ${BASE}`]: (route: Route) => {
      const estado = new URL(route.request().url()).searchParams.get('estado') ?? 'marcada'
      return lista(unidades.filter((u) => u.marca?.estado === estado).map(fila))(route)
    },
    [`GET ${BASE}/vehiculos/:uuid`]: (route: Route) => dato(detalle(tramo(route, 1)))(route),
    [`POST ${BASE}/vehiculos/:uuid`]: (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST marcar', body })
      const caso = tramo(route, 1)
      const estructura = campo(body, 'estructura') ?? null
      const suyas = unidades.filter((u) => u.caso === caso)
      const unidad = suyas.find((u) => u.estructura === estructura)
      if (unidad === undefined) {
        return responder(route, 422, {
          message:
            'Ese vehículo está partido: se compacta cada parte por separado. Elegí el chasis o la cabina.',
          errors: { regla: 'vehiculo_partido' },
        })
      }
      const directa = campo(body, 'desde') !== 'lista'
      if ((directa || unidad.puestas.length > 0) && typeof campo(body, 'motivo') !== 'string') {
        return responder(route, 422, {
          message: 'Decí por qué se compacta: el motivo queda registrado con tu nombre.',
          errors: { regla: 'falta_el_motivo' },
        })
      }
      const espera = unidad.pendientes.length > 0
      unidad.marca ??= {
        uuid: `aaaaaaaa-aaaa-4aaa-8aaa-${String(unidades.indexOf(unidad)).padStart(12, '0')}`,
        estado: espera ? 'esperando_autorizacion' : 'marcada',
        via: directa ? 'patio' : 'lista',
        motivo: typeof campo(body, 'motivo') === 'string' ? String(campo(body, 'motivo')) : null,
        autorizacion_uuid: espera ? AUTORIZACION : null,
      }
      return responder(route, 200, {
        data: marca(unidad.marca),
        message: espera
          ? 'Tiene algo pendiente: quedó esperando la autorización de un superior.'
          : 'Quedó listo para compactar. Sigue ocupando su lugar hasta que se lo lleven.',
      })
    },
    [`POST ${BASE}/:uuid/retiro`]: (route: Route, body: unknown) => {
      mandados.push({ clave: 'POST retiro', body })
      const unidad = unidades.find((u) => u.marca?.uuid === tramo(route, 2))
      if (unidad?.marca?.estado !== 'marcada') {
        return responder(route, 422, {
          message: 'Ese vehículo no está listo para compactar: primero hay que marcarlo.',
          errors: { regla: 'vehiculo_sin_marcar' },
        })
      }
      unidad.marca.estado = 'retirada'
      return responder(route, 200, {
        data: { ...marca(unidad.marca), lugar_liberado: unidad.donde },
        message: `Quedó registrado que se lo llevaron a compactar: ${unidad.donde} quedó libre.`,
      })
    },
  }
}
