import type { Route } from '@playwright/test'
import { COMPANIA, estado, FACTURA, type FichaSimulada } from './fichaSimulada'
import { responder } from './mockApi'
import { lista } from './respuestas'

const PLATA = {
  costo: 100000000,
  costo_usd: null,
  fecha_pago: null,
  cotizacion: null,
  cotizacion_pendiente: false,
  estado_pago: estado('adeuda', 'Se adeuda'),
  gastos: [],
  gastos_total: 0,
}
const facturaSimulada = (saldo: number) => ({
  uuid: 'fac-1',
  compania: COMPANIA,
  emisor: COMPANIA.razon_social,
  tipo_comprobante: 'FA',
  numero: '0001-00000001',
  fecha: '2026-12-10',
  importe_total: 100000000,
  saldo,
  pagada: saldo === 0,
  sin_detalle: false,
  url: null,
  vehiculos: [{ uuid: 'caso-1', rp: 4012, dominio: 'ZZ999ZZ', importe: null }],
})

/** Una factura que se carga desde la ficha y se paga con una orden; se suma a los de Casos. */
export function manejadoresDePagos(ficha: FichaSimulada, mandados: string[]) {
  const facturas: ReturnType<typeof facturaSimulada>[] = []
  return {
    'GET /casos/caso-1': (route: Route) =>
      responder(route, 200, { data: { ...ficha, ...PLATA, facturas } }),
    'GET /casos/facturas': (route: Route) => lista(facturas.filter(({ pagada }) => !pagada))(route),
    'POST /casos/facturas': (route: Route) => {
      mandados.push('factura')
      facturas.push(facturaSimulada(100000000))
      // Como el servidor: con la factura cargada deja de faltar.
      ficha.documentos_faltantes = ficha.documentos_faltantes.filter(
        ({ codigo }) => codigo !== FACTURA.codigo,
      )
      return responder(route, 201, {
        data: facturaSimulada(100000000),
        message: 'La factura quedó cargada.',
      })
    },
    'POST /casos/ordenes-pago': (route: Route) => {
      mandados.push('orden')
      facturas.splice(0, 1, facturaSimulada(0))
      return responder(route, 201, { data: ORDEN, message: 'Orden de pago 5 confirmada.' })
    },
    'GET /casos/ordenes-pago': lista([ORDEN]),
  }
}

const ORDEN = {
  uuid: 'op-1',
  numero: 5,
  compania: COMPANIA,
  fecha: '2026-12-18',
  importe_total: 100000000,
  medio: 'Transferencia',
  url: null,
  facturas: [
    {
      uuid: 'fac-1',
      tipo_comprobante: 'FA',
      numero: '0001-00000001',
      importe: 100000000,
      vehiculos: [],
    },
  ],
}
