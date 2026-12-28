import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ImprimirButton } from './ImprimirButton'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ImprimirButton', () => {
  it('arma la hoja, abre la impresión y la saca al terminar', async () => {
    const print = vi.fn(() => {
      expect(screen.getByText('Lo que sale en el papel')).toBeInTheDocument()
    })
    vi.stubGlobal('print', print)
    render(<ImprimirButton label="Imprimir" hoja={<p>Lo que sale en el papel</p>} />)
    expect(screen.queryByText('Lo que sale en el papel')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Imprimir' }))
    expect(print).toHaveBeenCalledOnce()

    act(() => {
      window.dispatchEvent(new Event('afterprint'))
    })
    expect(screen.queryByText('Lo que sale en el papel')).toBeNull()
  })
})
