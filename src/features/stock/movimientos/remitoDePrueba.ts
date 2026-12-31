import type { LineaDeRemito, Remito } from './remitosApi'

/** Datos ficticios para las pruebas de los remitos internos. */
export const lineaDePrueba: LineaDeRemito = {
  pieza_uuid: 'pieza-1',
  nombre: 'Óptica delantera izquierda',
  rp: 99001,
  vehiculo: 'Volkswagen Amarok 2016',
  identificacion: 'ZZ00000011',
  con_documentacion: true,
  estado_conservacion: 'bueno',
  origen_texto: 'Centro · Estante 7',
  recibida: null,
  diferencia_motivo: null,
}

export const otraLineaDePrueba: LineaDeRemito = {
  ...lineaDePrueba,
  pieza_uuid: 'pieza-2',
  nombre: 'Butaca delantera izquierda',
  identificacion: 'RP 99001',
  con_documentacion: false,
  estado_conservacion: null,
  origen_texto: 'Centro',
}

export const remitoDePrueba: Remito = {
  uuid: 'rem-1',
  numero: null,
  etiqueta: 'En preparación',
  estado: 'armado',
  fecha: '2026-10-06T09:30:00-03:00',
  origen: 'Centro',
  destino: 'Ruta',
  piezas: 2,
  origen_uuid: 'suc-centro',
  destino_uuid: 'suc-ruta',
  despachado_at: null,
  recibido_at: null,
  despacha: null,
  recibe: null,
  lineas: [lineaDePrueba, otraLineaDePrueba],
}

export const remitoDespachado: Remito = {
  ...remitoDePrueba,
  numero: 7,
  etiqueta: 'RI-0007',
  estado: 'despachado',
  despachado_at: '2026-10-06T10:00:00-03:00',
  despacha: 'Logística de Prueba',
}

export const LUGARES_DE_PRUEBA = {
  ubicaciones: [
    { uuid: 'suc-centro', nombre: 'Centro' },
    { uuid: 'suc-ruta', nombre: 'Ruta' },
  ],
}
