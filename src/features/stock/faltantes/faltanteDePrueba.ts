import type { Faltante } from './faltantesApi'

/** Datos ficticios para las pruebas del control de faltantes. */
export const faltanteDePrueba: Faltante = {
  uuid: 'faltante-1',
  cuando: '2026-10-06T09:30:00-03:00',
  pieza: {
    uuid: 'pieza-1',
    nombre: 'Cremallera de dirección',
    identificacion: 'RP 99001',
    rp: 99001,
    vehiculo: 'Volkswagen Amarok 2016',
    donde: 'Centro · Estante 7',
    situacion: 'en_estanteria',
  },
  el_sistema_decia: 'Centro · Estante 7',
  motivo: 'No está en ese estante',
  foto_url: '/api/v1/archivos/foto-1',
  registrado_por: 'Buscadora de Prueba',
  origen: 'registro',
  estado: 'abierto',
  resolucion: null,
  nota: null,
  resuelto_por: null,
  resuelto_at: null,
  autorizacion_uuid: null,
  puede_resolver_ajuste: false,
}

export const faltantePorRechazo: Faltante = {
  ...faltanteDePrueba,
  uuid: 'faltante-2',
  pieza: { ...faltanteDePrueba.pieza, uuid: 'pieza-2', nombre: 'Espejo exterior izquierdo' },
  motivo: 'No está en el vehículo',
  foto_url: null,
  origen: 'rechazo_orden',
  estado: 'esperando_aprobacion',
}

export const faltanteResuelto: Faltante = {
  ...faltanteDePrueba,
  uuid: 'faltante-3',
  pieza: { ...faltanteDePrueba.pieza, uuid: 'pieza-3', nombre: 'Paragolpes trasero' },
  origen: 'remito',
  estado: 'resuelto',
  resolucion: 'ubicacion_corregida',
  nota: 'Estaba en el estante de al lado',
  resuelto_por: 'Supervisora de Prueba',
  resuelto_at: '2026-10-06T15:00:00-03:00',
}

export const resumenDePrueba = {
  dias: 30,
  registradas: 3,
  esperando_aprobacion: 1,
  resueltas: 1,
  con_foto: 2,
}
