import type { Factura, OrdenDePago, Plata } from '../api/pagosApi'

/** Importes y facturas inventados para los tests. */
export const factura: Factura = {
  uuid: 'fac-1',
  compania: { uuid: 'com-1', razon_social: 'Aseguradora Ficticia' },
  emisor: 'Aseguradora Ficticia',
  tipo_comprobante: 'FA',
  numero: '0001-00000001',
  fecha: '2026-12-10',
  importe_total: 100000000,
  saldo: 100000000,
  pagada: false,
  sin_detalle: false,
  url: null,
  vehiculos: [{ uuid: 'caso-1', rp: 4005, dominio: 'ZZ999ZZ', importe: null }],
}
export const otraFactura: Factura = {
  ...factura,
  uuid: 'fac-2',
  numero: '0001-00000002',
  importe_total: 50000000,
  saldo: 20000050,
}

export const plata: Plata = {
  costo: 100000000,
  costo_usd: null,
  fecha_pago: null,
  cotizacion: null,
  cotizacion_pendiente: false,
  estado_pago: { valor: 'adeuda', etiqueta: 'Se adeuda', color: null },
  facturas: [],
  gastos: [
    {
      uuid: 'gasto-1',
      tipo: { valor: 'traslado', etiqueta: 'Traslado' },
      concepto: 'Grúa de prueba',
      importe: 25000000,
      fecha: '2026-12-11',
      url: null,
    },
  ],
  gastos_total: 25000000,
}

export const ordenDePago: OrdenDePago = {
  uuid: 'op-1',
  numero: 5,
  compania: factura.compania,
  fecha: '2026-12-18',
  importe_total: 120000050,
  medio: 'Transferencia',
  url: null,
  facturas: [],
}
