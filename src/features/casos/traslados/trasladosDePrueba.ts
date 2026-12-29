import type { Batea, Posicion, Transporte, Traslado, VehiculoParado } from '../api/trasladosApi'

/** Datos inventados para los tests de traslados y bateas. */
export const lugares = [
  { uuid: 'ubi-1', nombre: 'La Loma', activo: true },
  { uuid: 'ubi-2', nombre: 'Parque Industrial', activo: true },
  { uuid: 'ubi-3', nombre: 'Lugar dado de baja', activo: false },
]

export const enLaLoma: Posicion = {
  en_viaje: false,
  ubicacion: 'ubi-1',
  origen: null,
  destino: null,
  desde: '2026-12-10T12:00:00Z',
}

export const transporte: Transporte = {
  uuid: 'tr-1',
  razon_social: 'Grúas Ficticias',
  cuit: null,
  propio: false,
  emails: [],
  telefono: null,
  direccion: null,
  activo: true,
}

const vehiculo = {
  uuid: 'caso-1',
  rp: 4005,
  dominio: 'ZZ999ZZ',
  marca: 'Marca Ficticia',
  modelo: 'Modelo Uno',
  anio: 2019,
  numero_chasis: null,
  numero_motor: null,
  complicado: false,
}
export const parado: VehiculoParado = {
  ...vehiculo,
  posicion: enLaLoma,
  apto: true,
  motivo_no_apto: null,
}
export const otroParado: VehiculoParado = {
  ...parado,
  uuid: 'caso-2',
  rp: 4006,
  dominio: 'ZZ888ZZ',
}

export const traslado: Traslado = {
  uuid: 'tl-1',
  numero_orden: 7,
  estado: { valor: 'pedido', etiqueta: 'Pedido', color: null },
  origen: 'ubi-1',
  destino: 'ubi-2',
  emitida_at: '2026-12-20T12:00:00Z',
  responsable: 'Persona Prueba',
  comentario: null,
  vehiculo: null,
  tramos: [
    {
      uuid: 'tramo-1',
      orden: 1,
      origen: 'ubi-1',
      destino: 'ubi-2',
      batea: null,
      grua_propia: false,
      transporte: { uuid: 'tr-1', razon_social: 'Grúas Ficticias' },
      chofer: null,
      costo: 15000050,
      comentario: null,
      salida_at: null,
      llegada_at: null,
      cancelado_at: null,
    },
  ],
}

export const batea: Batea = {
  uuid: 'ba-1',
  numero: 3,
  estado: 'armada',
  origen: 'ubi-1',
  destino: 'ubi-2',
  transporte: { uuid: 'tr-1', razon_social: 'Grúas Ficticias', cuit: null, propio: false },
  chofer: null,
  comentario: null,
  remito_talonario: null,
  cot: null,
  armada_at: '2026-12-20T12:00:00Z',
  responsable: 'Otra Persona Prueba',
  salida_at: null,
  llegada_at: null,
  unidades: [{ ...vehiculo, numero_orden: 7 }],
}
