import { describe, expect, it } from 'vitest'
import { losQueEntran } from '../../e2e-real/puertas/identidad/perfil.ts'

const acceso = (clave: string, modulo: string) => ({ clave, modulo })
const claves = (accesos: { clave: string }[]) => accesos.map(({ clave }) => clave)

/** DH-30: si a una persona le tocan más de cuatro accesos, gana el primero de cada módulo. */
describe('los accesos que entran al inicio', () => {
  it('con cuatro o menos entran todos, en su orden', () => {
    const pocos = [acceso('casos', 'casos'), acceso('logistica', 'casos')]
    expect(claves(losQueEntran(pocos))).toEqual(['casos', 'logistica'])
  })
  it('si sobran, uno de cada módulo antes que el segundo de uno que ya tiene', () => {
    const soloLectura = [
      acceso('casos', 'casos'),
      acceso('tramites', 'tramites'),
      acceso('obleas', 'tramites'),
      acceso('catalogo', 'tramites'),
      acceso('consulta_stock', 'stock'),
      acceso('actividad', 'identidad'),
    ]
    expect(claves(losQueEntran(soloLectura))).toEqual([
      'casos',
      'tramites',
      'consulta_stock',
      'actividad',
    ])
  })
})
