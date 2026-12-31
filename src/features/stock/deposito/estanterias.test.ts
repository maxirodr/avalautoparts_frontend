import { depositoDePrueba } from './depositoDePrueba'
import { comoConservacion, opcionesDeEstanteria } from './estanterias'
import { alternar } from './marcadas'
import { esquemaDeEtiquetado } from './recibirYEtiquetarForm'

describe('opcionesDeEstanteria', () => {
  it('ofrece las que están en uso; la que no tiene lugares libres se puede elegir igual', () => {
    expect(opcionesDeEstanteria([depositoDePrueba])).toEqual([
      { value: 'est-1', label: 'Estante 7 · 0 libres' },
      { value: 'est-2', label: 'Al fondo' },
    ])
  })

  it('con varios depósitos, cada estantería va bajo el suyo', () => {
    const [primera] = opcionesDeEstanteria([depositoDePrueba], true)
    expect(primera).toEqual({ value: 'est-1', label: 'Estante 7 · 0 libres', group: 'Centro' })
  })
})

describe('comoConservacion', () => {
  it('sin calificar no manda un estado', () => {
    expect(comoConservacion('')).toBeNull()
    expect(comoConservacion('impecable')).toBeNull()
    expect(comoConservacion('bueno')).toBe('bueno')
  })
})

describe('alternar', () => {
  it('marca y desmarca una pieza sin tocar las demás', () => {
    const marcadas = alternar(alternar(new Set<string>(), 'a', true), 'b', true)
    expect([...alternar(marcadas, 'a', false)]).toEqual(['b'])
    expect([...marcadas]).toEqual(['a', 'b'])
  })
})

describe('esquemaDeEtiquetado', () => {
  const vacio = { codigo: '', estanteria: '', estado_conservacion: '', observacion: '' }

  it('quien ubica tiene que elegir la estantería; la oblea puede quedar para después', () => {
    const resultado = esquemaDeEtiquetado(true).safeParse(vacio)
    expect(resultado.error?.issues.map(({ path }) => path[0])).toEqual(['estanteria'])
    expect(esquemaDeEtiquetado(true).safeParse({ ...vacio, estanteria: 'est-1' }).success).toBe(
      true,
    )
  })

  it('quien solo pega tiene que leer o tipear la oblea', () => {
    const resultado = esquemaDeEtiquetado(false).safeParse(vacio)
    expect(resultado.error?.issues[0]?.message).toBe('Escaneá la oblea o tipeá su número.')
    expect(esquemaDeEtiquetado(false).safeParse({ ...vacio, codigo: ' ZZ00000011 ' }).data).toEqual(
      { ...vacio, codigo: 'ZZ00000011' },
    )
  })

  it('la observación no pasa del largo que guarda el servidor', () => {
    const larga = { ...vacio, estanteria: 'est-1', observacion: 'a'.repeat(256) }
    expect(esquemaDeEtiquetado(true).safeParse(larga).success).toBe(false)
  })
})
