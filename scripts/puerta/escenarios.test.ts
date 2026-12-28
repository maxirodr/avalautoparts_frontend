import { describe, expect, it } from 'vitest'
import { moduloSchema, pantallasSchema } from './escenarios.ts'

const fuera = { noCuenta: 'fuera de esta entrega', porque: 'DH-31' }

/** Lo que un módulo declara como que no cuenta tiene que poder cargarse, con su cita. */
describe('cargar escenarios y pantallas', () => {
  it('acepta las filas que no cuentan, junto a las de siempre', () => {
    const pantallas = { a: fuera, b: { sinProbar: 'motivo' }, c: { camino: 'x' } }
    expect(pantallasSchema.parse({ pantallas }).pantallas).toEqual(pantallas)
    const escenarios = { a: fuera, b: () => Promise.resolve({}) }
    expect(Object.keys(moduloSchema.parse({ escenarios }).escenarios)).toEqual(['a', 'b'])
  })
  it('rechaza un estado que no existe o una fila sin cita', () => {
    expect(() =>
      pantallasSchema.parse({ pantallas: { a: { noCuenta: 'otra cosa', porque: 'x' } } }),
    ).toThrow()
    expect(() =>
      pantallasSchema.parse({ pantallas: { a: { noCuenta: 'de otra entrega', porque: '' } } }),
    ).toThrow()
  })
})
