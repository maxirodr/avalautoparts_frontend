import { dondeDeLaOrden, dondeEsta, haceCuanto, nombreDelVehiculo } from './textos'

const ahora = new Date('2026-12-30T12:00:00-03:00')

it('dice hace cuánto está una orden en minutos, horas o días', () => {
  expect(haceCuanto('2026-12-30T11:35:00-03:00', ahora)).toBe('25 min')
  expect(haceCuanto('2026-12-30T09:00:00-03:00', ahora)).toBe('3 h')
  expect(haceCuanto('2026-12-27T12:00:00-03:00', ahora)).toBe('3 d')
  // Un reloj apenas adelantado no muestra tiempo negativo.
  expect(haceCuanto('2026-12-30T12:00:30-03:00', ahora)).toBe('0 min')
})

it('arma el vehículo con lo que se sabe y dice dónde está', () => {
  expect(nombreDelVehiculo({ marca: 'Volkswagen', modelo: null, anio: 2016 })).toBe(
    'Volkswagen 2016',
  )
  expect(dondeEsta({ donde_esta: 'La Loma · C-3' }, 'La Loma')).toBe('La Loma · C-3')
  expect(dondeEsta({ donde_esta: null }, 'La Loma')).toBe('La Loma')
  expect(dondeEsta(null, null)).toBe('Sin lugar todavía')
})

it('con el vehículo partido dice en qué parte está la pieza antes del lugar', () => {
  const vehiculo = { donde_esta: 'Centro · Al fondo' }
  expect(dondeDeLaOrden({ vehiculo, ubicacion: 'Centro', parte: 'cabina' })).toBe(
    'En la cabina · Centro · Al fondo',
  )
  expect(dondeDeLaOrden({ vehiculo, ubicacion: 'Centro', parte: 'chasis' })).toBe(
    'En el chasis · Centro · Al fondo',
  )
  expect(dondeDeLaOrden({ vehiculo, ubicacion: 'Centro', parte: null })).toBe('Centro · Al fondo')
})
