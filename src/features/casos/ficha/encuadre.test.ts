import { AJUSTE_INICIAL, recorteDe } from './encuadre'

describe('recorteDe', () => {
  it('de una foto vertical toma todo el ancho, en 3×2 y centrado', () => {
    expect(recorteDe({ ancho: 3000, alto: 4000 }, AJUSTE_INICIAL)).toEqual({
      x: 0,
      y: 1000,
      ancho: 3000,
      alto: 2000,
    })
  })

  it.each([
    [
      { ancho: 4000, alto: 3000 },
      { tamanio: 37, horizontal: 100, vertical: 100 },
    ],
    [
      { ancho: 1, alto: 5000 },
      { tamanio: 100, horizontal: 100, vertical: 100 },
    ],
    [
      { ancho: 1601, alto: 1067 },
      { tamanio: 100, horizontal: 100, vertical: 0 },
    ],
  ])('nunca se sale de la foto (%o, %o)', (foto, ajuste) => {
    const { x, y, ancho, alto } = recorteDe(foto, ajuste)
    expect(x).toBeGreaterThanOrEqual(0)
    expect(y).toBeGreaterThanOrEqual(0)
    expect(x + ancho).toBeLessThanOrEqual(foto.ancho)
    expect(y + alto).toBeLessThanOrEqual(foto.alto)
  })
})
