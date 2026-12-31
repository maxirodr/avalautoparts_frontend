import type { FichaDePieza, OpcionesDelMostrador, Pieza } from '../api/stockApi'

/** Datos ficticios para las pruebas del stock. */
export const opcionesDePrueba: OpcionesDelMostrador = {
  piezas: [
    { id: 1, nombre: 'Puerta delantera izquierda' },
    { id: 2, nombre: 'Puerta delantera derecha' },
  ],
  marcas: [{ id: 10, nombre: 'Volkswagen' }],
  modelos: [{ id: 22, nombre: 'Amarok', marca_id: 10 }],
  combustibles: ['Diésel'],
  ubicaciones: [{ id: 5, nombre: 'Parque Industrial' }],
}

export const piezaDePrueba: Pieza = {
  uuid: 'pieza-1',
  nombre: 'Puerta delantera izquierda',
  rp: 99001,
  oblea: null,
  codigo_historico: null,
  vehiculo: {
    marca: 'Volkswagen',
    modelo: 'Amarok',
    version: null,
    anio: 2016,
    combustible: 'Diésel',
  },
  grupo: 'suelta',
  donde: 'vehiculo',
  ubicacion: 'Parque Industrial · D-2',
  situacion: 'puesta',
  confirmacion: 'sugerida',
  con_documentacion: true,
  estado_conservacion: null,
  pendiente_de_habilitacion: true,
  paso_del_tramite: null,
  foto_url: null,
  foto_url_miniatura: null,
  foto_es_del_vehiculo: false,
}

export const fichaDePrueba: FichaDePieza = {
  uuid: 'pieza-1',
  nombre: 'Puerta delantera izquierda',
  rp: 99001,
  oblea: 'AB00000001',
  codigo_historico: null,
  vehiculo: { ...piezaDePrueba.vehiculo, uuid: 'caso-1', dominio: 'ZZ999ZZ' },
  grupo: 'suelta',
  donde: 'vehiculo',
  ubicacion: 'Parque Industrial · D-2',
  situacion: 'puesta',
  confirmacion: 'confirmada',
  con_documentacion: true,
  estado_conservacion: 'bueno',
  tiene_documento_propio: false,
  habilitacion: 'habilitada',
  observacion: 'Un raspón abajo',
  fotos: [],
  fotos_del_vehiculo: [
    { uuid: 'f1', url: '/api/v1/archivos/f1', url_miniatura: '/api/v1/archivos/f1/thumb' },
    { uuid: 'f2', url: '/api/v1/archivos/f2', url_miniatura: '/api/v1/archivos/f2/thumb' },
  ],
  historia: [
    {
      que: 'confirmacion',
      desde: 'sugerida',
      hacia: 'confirmada',
      motivo: null,
      cuando: '2026-12-01T10:00:00-03:00',
      quien: 'Buscadora de Prueba',
    },
    {
      que: 'alta',
      desde: null,
      hacia: 'puesta',
      motivo: null,
      cuando: '2026-11-30T10:00:00-03:00',
      quien: null,
    },
  ],
}
