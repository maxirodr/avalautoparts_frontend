import type { Route } from '@playwright/test'
import { estado } from './fichaSimulada'
import { responder } from './mockApi'
import { lista } from './respuestas'

const EXPEDIENTE = {
  caso: {
    uuid: 'caso-1',
    rp: 4012,
    dominio: 'ZZ999ZZ',
    marca: 'Marca de prueba',
    modelo: 'Modelo de prueba',
    anio: 2020,
    variante: null,
    complicado: false,
  },
  registro: 'Registro de prueba',
  provincia_id: 1,
  registro_actual: 'Registro de prueba',
  provincia_actual_id: 1,
  ente: estado('provincia', 'Provincia'),
  tipo_gestion: '08',
  lleva_factura: false,
  factura_determinada: true,
  deuda_patentes: null,
  deuda_multas: null,
  camino: estado('largo', 'Se transfiere a nombre de Aval'),
  espera_desde: null,
  espera_vence_el: null,
  a_autofacturar: true,
  venta: null,
  denuncia_requerida: null,
  denuncia: null,
  vuelve_a_la_baja: null,
  cerrado_at: null,
  compras: [],
  exencion: null,
  tenencias: [],
  cuotas: [],
  multas: [],
  costo_mantenimiento: { de_la_empresa: 0, del_cliente: 0 },
}
const TRANSFERENCIA = {
  uuid: 'trf-1',
  tipo: estado('a_aval', 'A nombre de Aval'),
  comprador: null,
  fecha: '2026-12-18',
  titulo: '/papel',
}
const TRAMITE = {
  uuid: 'tra-1',
  momento: estado('al_ingresar', 'Al ingresar'),
  tipo: estado('cambio', 'Cambio'),
  ente: 'Ente de prueba',
  radicacion_anterior: 'Registro de prueba',
  radicacion_nueva: 'Registro nuevo',
  pendiente: true,
  fecha: null,
  comprobante: null,
}

/** Un 08 que hay que transferir a Aval: al registrarlo aparece el trámite impositivo. */
export function manejadoresDel08() {
  let transferido = false
  const actual = () => ({
    ...EXPEDIENTE,
    transferencias: transferido ? [TRANSFERENCIA] : [],
    tramites: transferido ? [TRAMITE] : [],
  })
  return {
    'GET /casos08': (route: Route) => lista([actual()])(route),
    'GET /casos08/resumen': (route: Route) =>
      responder(route, 200, {
        data: [{ ...estado('transferir_a_aval', 'Transferir a Aval'), cantidad: 1 }],
      }),
    'GET /casos08/caso-1': (route: Route) => responder(route, 200, { data: actual() }),
    'POST /casos08/caso-1/transferencias': (route: Route) => {
      transferido = true
      return responder(route, 201, {
        data: actual(),
        message: 'La transferencia quedó registrada.',
      })
    },
  }
}
