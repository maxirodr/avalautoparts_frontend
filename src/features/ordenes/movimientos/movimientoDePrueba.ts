import type { Movimiento } from '../api/movimientosApi'

const HACE_UN_RATO = new Date(Date.now() - 20 * 60_000).toISOString()

const VEHICULO = {
  caso_uuid: 'caso-1',
  rp: 99001,
  marca: 'Volkswagen',
  modelo: 'Amarok',
  anio: 2016,
  donde_esta: 'Zona A · Sector 3',
}

/** Datos ficticios: un pedido a las grúas sin tomar, con un cliente esperando. */
export const movimientoDePrueba: Movimiento = {
  uuid: 'movimiento-1',
  estado: 'pendiente',
  estado_etiqueta: 'Sin tomar',
  abierto: true,
  vehiculo: VEHICULO,
  parte: null,
  mandado_a_desarmar: false,
  origen: 'Predio Ruta',
  destino: {
    area: 'exterior',
    area_etiqueta: 'Desarme exterior',
    ubicaciones: [{ uuid: 'ubi-1', nombre: 'Parque Industrial' }],
    llego_a: null,
  },
  ordenes_esperando: 2,
  cliente_esperando: true,
  responsable: null,
  pedido_at: HACE_UN_RATO,
  tomado_at: null,
  cerrado_at: null,
  es_mio: false,
  se_puede_tomar: true,
}

export const movimientoTomado: Movimiento = {
  ...movimientoDePrueba,
  uuid: 'movimiento-2',
  estado: 'tomado',
  estado_etiqueta: 'Tomado',
  vehiculo: { ...VEHICULO, caso_uuid: 'caso-2', rp: 99002 },
  parte: 'cabina',
  ordenes_esperando: 1,
  cliente_esperando: false,
  responsable: { uuid: 'persona-grua', nombre: 'Gruista Prueba' },
  tomado_at: HACE_UN_RATO,
  se_puede_tomar: false,
}
