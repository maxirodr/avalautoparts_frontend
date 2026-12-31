import type { OpcionesDelPedido, PiezaParaPedir } from '../api/pedidoApi'
import { desarmador } from '../ordenesDePrueba'

/** Datos ficticios para las pruebas del pedido de desarme. */
export const capotParaPedir: PiezaParaPedir = {
  uuid: 'pieza-2',
  catalogo_uuid: 'catalogo-2',
  codigo: '0120',
  descripcion: 'Capot',
  condicion_entrega: 'SIN LA TRABA',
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
}

/** Lo que el servidor avisa cuando ya hay una igual o equivalente en un depósito. */
export const stockExistenteDePrueba = {
  cantidad: 2,
  piezas: [
    {
      uuid: 'pieza-guardada-1',
      rp: 99010,
      oblea: 'ZZ00000021',
      vehiculo: { marca: 'Volkswagen', modelo: 'Amarok', version: null, anio: 2016 },
      donde: 'Ruta · Estante 7',
      equivalente: false,
      codigo_equivalencia: null,
    },
    {
      uuid: 'pieza-guardada-2',
      rp: 99011,
      oblea: null,
      vehiculo: { marca: 'Volkswagen', modelo: 'Saveiro', version: null, anio: 2014 },
      donde: 'Centro · Al fondo',
      equivalente: true,
      codigo_equivalencia: 'EQ-CAPOT',
    },
  ],
}

export const motorParaPedir: PiezaParaPedir = {
  ...capotParaPedir,
  uuid: 'pieza-4',
  catalogo_uuid: 'catalogo-4',
  codigo: '0200',
  descripcion: 'Motor semiarmado',
  condicion_entrega: 'SIN DESPIEZAR',
  area: 'interior',
  area_etiqueta: 'Desarme de interior',
  se_desarma_ahi: false,
  a_confirmar: true,
  con_documentacion: true,
  necesita_autorizacion: true,
}

export const opcionesDePrueba: OpcionesDelPedido = {
  vehiculo: { caso_uuid: 'caso-1', rp: 99001, marca: 'Volkswagen', modelo: 'Amarok', anio: 2016 },
  donde_esta: 'Parque Industrial · D-2',
  ubicacion: 'Parque Industrial',
  bloqueo: null,
  puede: { consultar: true, pedir: true },
  piezas: [capotParaPedir, motorParaPedir],
  cliente_esperando: { usadas: 2, limite: 3 },
  sucursales_retiro: [
    { uuid: 'suc-centro', nombre: 'Centro' },
    { uuid: 'suc-ruta', nombre: 'Ruta' },
  ],
  sucursal_retiro_uuid: 'suc-centro',
  personas: [desarmador],
}
