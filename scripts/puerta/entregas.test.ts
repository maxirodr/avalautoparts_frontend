import { describe, expect, it } from 'vitest'
import { deOtraEntrega, entregasDelBacklog } from './entregas.ts'
import { separarPorEntrega, type Historia } from './historias.ts'
import { esVerde, type DatosDelInforme } from './informe.ts'

const BACKLOG = `| Ítem | Historias |
| --- | --- |
| E1-CAS-11 | H-ADM-25 |
| E2-CAS-01 | H-LOG-14, H-SUP-17 |
| E2-STK-05 | H-ADM-26, H-LOG-14 |
| E3-VEN-08 | H-SUP-15 |
| E1-CAS-12 | Una descripción que nombra H-ADM-25 sin ser la tabla |
`
const entregas = entregasDelBacklog(BACKLOG)
const historia = (id: string): Historia => {
  const entrega = entregas.get(id)
  return { id, titulo: id, modulo: 'casos', ...(entrega === undefined ? {} : { entrega }) }
}

describe('la entrega de cada historia, según el backlog', () => {
  it('es la primera de los ítems que la nombran, y solo cuenta la tabla ítem → historias', () => {
    expect(entregas.get('H-ADM-25')).toEqual({ entrega: 1, items: ['E1-CAS-11'] })
    expect(entregas.get('H-LOG-14')).toEqual({ entrega: 2, items: ['E2-CAS-01', 'E2-STK-05'] })
    expect(deOtraEntrega(entregas.get('H-ADM-25'))).toBeNull()
    expect(deOtraEntrega(entregas.get('H-LOG-14'))).toBeNull()
    expect(deOtraEntrega(entregas.get('H-SUP-15'))).toContain('backlog E3-VEN-08')
  })
  it('la de una entrega posterior no se corre y queda aparte; la que no figura cuenta', () => {
    const { propias, ajenas } = separarPorEntrega(
      ['H-ADM-25', 'H-LOG-14', 'H-BUS-10'].map(historia),
    )
    expect(propias.map(({ id }) => id)).toEqual(['H-ADM-25', 'H-LOG-14', 'H-BUS-10'])
    expect(separarPorEntrega([historia('H-SUP-15')]).ajenas[0]?.detalle).toContain('E3-VEN-08')
    expect(ajenas).toEqual([])
  })
  it('no suma ni resta para el verde', () => {
    const datos: DatosDelInforme = {
      fecha: 'hoy',
      commits: { front: 'a', backend: 'b' },
      esperado: { modulo: 'casos', rutas: [], acciones: [] },
      usuarios: ['administracion'],
      huecos: [],
      acciones: [
        { accion: 'x', usuario: 'administracion', esperado: 'si', estado: 'hizo', detalle: null },
      ],
      pantallas: [],
      comprobaciones: [],
      historias: [{ que: 'H-LOG-14', estado: 'de otra entrega', detalle: 'E2' }],
    }
    expect(esVerde(datos)).toBe(true)
    expect(
      esVerde({ ...datos, historias: [{ que: 'H', estado: 'sin probar', detalle: null }] }),
    ).toBe(false)
  })
})
