import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { Casos08Page } from './Casos08Page'
import { expedienteDePrueba } from './expedienteDePrueba'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Casos08Page', () => {
  it('lista los 08 y dice cuántos esperan cada cosa', async () => {
    stubApi({
      'GET /casos08': pagina([expedienteDePrueba]),
      'GET /casos08/resumen': ok([
        { valor: 'transferir_a_aval', etiqueta: 'Transferir a Aval', cantidad: 3 },
      ]),
    })
    renderWithProviders(<Casos08Page />, {
      perfil: { ...perfilDePrueba, permisos: ['casos08.gestionar'] },
      path: '/circuito-del-08',
      entry: '/circuito-del-08',
    })
    expect(await screen.findByRole('link', { name: '4012' })).toHaveAttribute(
      'href',
      '/circuito-del-08/caso-1',
    )
    await userEvent.selectOptions(
      await screen.findByLabelText('Qué falta hacer'),
      'Transferir a Aval (3)',
    )
    expect(await screen.findByRole('link', { name: '4012' })).toBeVisible()
  })
})
