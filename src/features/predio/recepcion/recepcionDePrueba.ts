import type { PiezaEsperada, PredioLibre, Vehiculo } from '../api/predioApi'

/** Datos ficticios para las pruebas del predio. */
export const vehiculoDePrueba: Vehiculo = {
  uuid: 'caso-1',
  rp: 99001,
  tipo_caso: 'ipv',
  dominio: 'ZZ999ZZ',
  marca: 'Volkswagen',
  modelo: 'Amarok',
  version: null,
  anio: 2016,
  numero_chasis: 'CHASISFICTICIO1',
  marca_fisica: 'rp',
  apto: true,
  motivo_no_apto: null,
  en_predio: false,
  ubicacion: null,
  recepcion_uuid: null,
  fotos: [],
}

export const piezasDePrueba: PiezaEsperada[] = [
  { uuid: 'pieza-1', descripcion: 'Faro derecho', con_documentacion: true },
  { uuid: 'pieza-2', descripcion: 'Paragolpes trasero', con_documentacion: true },
  { uuid: 'pieza-3', descripcion: 'Cubierta', con_documentacion: false },
]

export const lugaresDePrueba: PredioLibre[] = [
  {
    uuid: 'predio-1',
    nombre: 'Garrafas',
    sectores: [
      { uuid: 'sector-9', etiqueta: 'A-1', es_provisorio: false, libres: 4, lleno: false },
    ],
  },
  {
    uuid: 'predio-2',
    nombre: 'Parque Industrial',
    sectores: [
      { uuid: 'sector-1', etiqueta: 'D-1', es_provisorio: false, libres: 0, lleno: true },
      { uuid: 'sector-2', etiqueta: 'D-2', es_provisorio: false, libres: 3, lleno: false },
      { uuid: 'sector-3', etiqueta: 'Descarga', es_provisorio: true, libres: null, lleno: false },
    ],
  },
]
