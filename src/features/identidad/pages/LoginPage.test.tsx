import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { SessionProvider } from '@/app/permissions/SessionProvider'
import { apiRequest } from '@/shared/api/httpClient'
import { jsonResponse } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { z } from 'zod'
import { RequireSession } from '../session/RequireSession'
import { LoginPage } from './LoginPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('si termina el horario con la sesión abierta, la pantalla de entrar dice por qué se cerró', async () => {
  const mensaje = 'Terminó tu horario de acceso: se cerró la sesión.'
  stubApi({
    'GET /identidad/sucursales': ok([]),
    'GET /algo': () =>
      jsonResponse(401, { message: mensaje, errors: { acceso: 'fuera_de_horario' } }),
    'GET /otra-cosa': () => jsonResponse(401, { message: 'No autenticado.' }),
  })
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SessionProvider initialState={{ status: 'authenticated', permissions: new Set() }}>
        <MemoryRouter>
          <Routes>
            <Route path="/" element={<RequireSession>Trabajando</RequireSession>} />
            <Route path="/entrar" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </QueryClientProvider>,
  )
  expect(screen.getByText('Trabajando')).toBeVisible()

  await act(async () => {
    await apiRequest('/algo', { schema: z.unknown() }).catch(() => undefined)
    // El siguiente pedido ya no lleva explicación: no puede tapar la primera.
    await apiRequest('/otra-cosa', { schema: z.unknown() }).catch(() => undefined)
  })
  expect(await screen.findByText(mensaje)).toBeVisible()
})
