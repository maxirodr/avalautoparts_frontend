import type { Equivalencia, OpcionesDeEquivalencias } from './equivalenciasApi'

/** Datos ficticios para las pruebas de los códigos de equivalencia. */
export const opcionesDePrueba: OpcionesDeEquivalencias = {
  piezas: [
    { id: 1, codigo: '0120', nombre: 'Capot' },
    { id: 2, codigo: '0200', nombre: 'Óptica delantera izquierda' },
  ],
  modelos: [
    { marca_id: 10, marca: 'Volkswagen', modelo_id: 22, modelo: 'Amarok' },
    { marca_id: 10, marca: 'Volkswagen', modelo_id: 23, modelo: 'Saveiro' },
    { marca_id: 11, marca: 'Marca Inventada', modelo_id: 30, modelo: 'Modelo Uno' },
  ],
}

export const equivalenciaDePrueba: Equivalencia = {
  uuid: 'equivalencia-1',
  codigo: 'EQ-CAPOT',
  descripcion: 'Mismo capot, cambia la traba',
  pieza: { id: 1, codigo: '0120', nombre: 'Capot' },
  modelos: [
    {
      marca_id: 10,
      marca: 'Volkswagen',
      modelo_id: 22,
      modelo: 'Amarok',
      anio_desde: 2010,
      anio_hasta: 2016,
      nota: null,
    },
    {
      marca_id: 10,
      marca: 'Volkswagen',
      modelo_id: 23,
      modelo: 'Saveiro',
      anio_desde: 2014,
      anio_hasta: 2014,
      nota: 'Solo cabina simple',
    },
  ],
}
