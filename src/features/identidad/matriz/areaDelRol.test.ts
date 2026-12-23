import { areaElegida, areaFaltante } from './areaDelRol'

const ventas = { uuid: 'a-ventas', nombre: 'Ventas' }
const predio = { uuid: 'a-predio', nombre: 'Predio' }

describe('el área de un rol nuevo', () => {
  it('con una sola área administrada, ya viene elegida', () => {
    expect(areaElegida([ventas])).toBe('a-ventas')
    expect(areaElegida([ventas, predio])).toBe('')
    expect(areaElegida(null)).toBe('')
  })

  it('es obligatoria solo para quien administra áreas', () => {
    expect(areaFaltante([ventas, predio], '')).toBe('Elegí en qué área queda el rol.')
    expect(areaFaltante([ventas, predio], 'a-predio')).toBeNull()
    expect(areaFaltante(null, '')).toBeNull()
  })
})
