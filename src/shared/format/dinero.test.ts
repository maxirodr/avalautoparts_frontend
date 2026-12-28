import { centavosDe, importeEditable, pesos } from './dinero'

describe('dinero', () => {
  it('muestra los centavos solo si hay', () => {
    expect(pesos(32_000_000)).toBe('$ 320.000')
    expect(pesos(5)).toBe('$ 0,05')
    expect(pesos(-123_450)).toBe('-$ 1.234,50')
  })

  it.each([
    ['320.000', 32_000_000],
    ['320000', 32_000_000],
    ['$ 1.234,5', 123_450],
    ['0,07', 7],
  ])('lee «%s»', (texto, centavos) => {
    expect(centavosDe(texto)).toBe(centavos)
  })

  it.each(['', '12.34', '1,234.50', 'mil', '-5', '1,234'])('no adivina con «%s»', (texto) => {
    expect(centavosDe(texto)).toBeNull()
  })

  it('lo guardado vuelve al campo tal cual', () => {
    expect(centavosDe(importeEditable(123_456_789))).toBe(123_456_789)
    expect(importeEditable(null)).toBe('')
  })
})
