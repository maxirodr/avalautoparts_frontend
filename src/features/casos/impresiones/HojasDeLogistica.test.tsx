import { render, screen, within } from '@testing-library/react'
import type { Batea, Traslado } from '../api/trasladosApi'
import { fichaDelCaso } from '../casosDePrueba'
import { batea, lugares, traslado } from '../traslados/trasladosDePrueba'
import { ContenidoDelRemito } from './ContenidoDelRemito'
import { OrdenDeTraslado } from './OrdenDeTraslado'

const nombreDelLugar = (uuid: string | null) =>
  lugares.find((lugar) => lugar.uuid === uuid)?.nombre ?? ''

const [tramo] = traslado.tramos
const [unidadDePrueba] = batea.unidades
if (tramo === undefined || unidadDePrueba === undefined) throw new Error('Faltan datos de prueba')

function imprimirOrden(cambios: Partial<Traslado> = {}) {
  render(
    <OrdenDeTraslado
      caso={fichaDelCaso}
      traslado={{ ...traslado, ...cambios }}
      nombreDelLugar={nombreDelLugar}
    />,
  )
}
const renglonDelTramo = () => within(screen.getAllByRole('row')[1] ?? document.body)

describe('La orden de traslado impresa', () => {
  it('lleva el número, quién lo lleva, con qué costo y con qué comentario', () => {
    imprimirOrden({
      comentario: 'Pasar antes de las 18',
      tramos: [{ ...tramo, chofer: 'Chofer Ficticio', comentario: 'Llamar al llegar' }],
    })
    expect(screen.getByRole('heading', { name: 'AVAL · ORDEN DE TRASLADO 7' })).toBeVisible()
    expect(screen.getByText('Pasar antes de las 18')).toBeVisible()
    const renglon = renglonDelTramo()
    expect(renglon.getByText('Grúas Ficticias · Chofer Ficticio')).toBeVisible()
    expect(renglon.getByText('$ 150.000,50')).toBeVisible()
    expect(renglon.getByText('Llamar al llegar')).toBeVisible()
  })

  it('con grúa propia dice que es propia', () => {
    imprimirOrden({ tramos: [{ ...tramo, grua_propia: true, transporte: null }] })
    expect(renglonDelTramo().getByText('Grúa propia')).toBeVisible()
  })

  it('sin el costo que manda el servidor no hay columna de costo', () => {
    const tramoSinCosto = { ...tramo }
    delete tramoSinCosto.costo
    imprimirOrden({ tramos: [tramoSinCosto] })
    expect(screen.queryByRole('columnheader', { name: 'Costo' })).toBeNull()
  })
})

describe('El contenido para el remito del talonario', () => {
  const conCostos: Batea = {
    ...batea,
    costo_total: 30000000,
    unidades: [
      { ...unidadDePrueba, ...unidad('caso-1', 4005, 'ZZ999ZZ'), costo: 10000000 },
      { ...unidadDePrueba, ...unidad('caso-2', 4006, 'ZZ888ZZ'), costo: 20000000 },
    ],
  }

  it('lista cada unidad con su patente y su costo', () => {
    render(<ContenidoDelRemito batea={conCostos} nombreDelLugar={nombreDelLugar} />)
    expect(screen.getByText('Batea 3')).toBeVisible()
    const primera = within(screen.getByRole('row', { name: /ZZ999ZZ/ }))
    expect(primera.getByText('$ 100.000')).toBeVisible()
    const segunda = within(screen.getByRole('row', { name: /ZZ888ZZ/ }))
    expect(segunda.getByText('$ 200.000')).toBeVisible()
    expect(screen.getByText('Costo del viaje: $ 300.000')).toBeVisible()
  })

  it('sin el costo que manda el servidor no muestra importes', () => {
    render(<ContenidoDelRemito batea={batea} nombreDelLugar={nombreDelLugar} />)
    expect(screen.getByRole('row', { name: /ZZ999ZZ/ })).toBeVisible()
    expect(screen.queryByRole('columnheader', { name: 'Costo' })).toBeNull()
    expect(screen.queryByText(/Costo del viaje/)).toBeNull()
  })
})

function unidad(uuid: string, rp: number, dominio: string) {
  return { uuid, rp, dominio, numero_orden: rp }
}
