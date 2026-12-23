import type { OpcionesDelMostrador } from '../api/stockApi'
import { leerBusqueda } from './leerBusqueda'

const opciones: OpcionesDelMostrador = {
  piezas: [
    { id: 1, nombre: 'Puerta delantera izquierda' },
    { id: 2, nombre: 'Puerta delantera derecha' },
    { id: 3, nombre: 'Capó' },
    { id: 4, nombre: 'Capó interior' },
  ],
  marcas: [{ id: 10, nombre: 'Volkswagen' }],
  modelos: [
    { id: 20, nombre: 'Gol', marca_id: 10 },
    { id: 21, nombre: 'Gol Trend', marca_id: 10 },
    { id: 22, nombre: 'Amarok', marca_id: 10 },
  ],
  combustibles: ['Diésel'],
  ubicaciones: [],
}
const leer = (texto: string) => leerBusqueda(texto, opciones)

it('entiende pieza, modelo y año escritos de corrido, sin importar tildes ni mayúsculas', () => {
  expect(leer('PUERTA delantera izquierda amarok 2016').filtros).toEqual({
    pieza_catalogo_id: '1',
    marca_id: '10',
    modelo_id: '22',
    anio: '2016',
  })
  expect(leer('capo volkswagen').filtros).toEqual({ pieza_catalogo_id: '3', marca_id: '10' })
})

it('un número solo es un RP, aunque parezca un año', () => {
  expect(leer('2016').filtros).toEqual({ rp: '2016' })
  expect(leer('RP 3990').filtros).toEqual({ rp: '3990' })
})

it('reconoce una oblea con sus espacios o ceros', () => {
  expect(leer('AB00000001').filtros).toEqual({ oblea: 'AB00000001' })
  expect(leer('00181207').filtros).toEqual({ oblea: '00181207' })
})

it('toma el modelo de nombre más largo', () => {
  expect(leer('gol trend').filtros).toEqual({ marca_id: '10', modelo_id: '21' })
})

it('si hay varias piezas posibles las ofrece, y lo que no reconoce lo dice', () => {
  expect(leer('puerta amarok').piezasPosibles.map(({ id }) => id)).toEqual([1, 2])
  expect(leer('turbina amarok')).toMatchObject({ sinReconocer: 'turbina', piezasPosibles: [] })
})
