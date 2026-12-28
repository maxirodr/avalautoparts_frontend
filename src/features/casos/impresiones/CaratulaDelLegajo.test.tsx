import { render, screen } from '@testing-library/react'
import { fichaDelCaso } from '../casosDePrueba'
import { CaratulaDelLegajo } from './CaratulaDelLegajo'

describe('La carátula del legajo', () => {
  it('lleva el RP y los datos del caso, en la hoja de letra grande', () => {
    const { container } = render(<CaratulaDelLegajo caso={fichaDelCaso} />)

    expect(container.firstElementChild).toHaveClass('hoja--grande')
    expect(screen.getByText('RP 4005')).toHaveClass('hoja__rp')
    for (const dato of ['ZZ999ZZ', '04D', 'Aseguradora Ficticia', 'SIN-1']) {
      expect(screen.getByText(dato)).toBeVisible()
    }
    expect(screen.getByText(/Marca Ficticia Modelo Uno/)).toBeVisible()
  })
})
