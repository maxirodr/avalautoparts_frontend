import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { FichaDePieza } from '../api/stockApi'
import { fichaDePrueba } from '../mostrador/stockDePrueba'
import { PiezaPage } from './PiezaPage'

function abrir(cambios: Partial<FichaDePieza> = {}) {
  stubApi({ 'GET /stock/piezas/pieza-1': ok({ ...fichaDePrueba, ...cambios }) })
  renderWithProviders(<PiezaPage />, {
    perfil: perfilDePrueba,
    path: '/stock/piezas/:pieza',
    entry: '/stock/piezas/pieza-1',
  })
}

it('dice de qué vehículo salió, su oblea, dónde está y todo lo que le pasó', async () => {
  abrir()
  expect(await screen.findByText('RP 99001')).toBeInTheDocument()
  expect(screen.getByText(/Volkswagen Amarok 2016 · Diésel · ZZ999ZZ/)).toBeInTheDocument()
  expect(screen.getByText('AB00000001')).toBeInTheDocument()
  const historia = within(screen.getByRole('region', { name: 'Su historia' }))
  expect(historia.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
    expect.stringContaining('ConfirmadaBuscadora de Prueba'),
    expect.stringContaining('Entró al stock: En el vehículoEl sistema'),
  ])
})

it('sin foto propia muestra las del vehículo y se puede cambiar cuál se manda', async () => {
  abrir()
  expect(await screen.findByText(/esta es del vehículo del que sale/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Ver la foto 2' }))
  expect(screen.getByRole('img', { name: /Vehículo de/ })).toHaveAttribute(
    'src',
    '/api/v1/archivos/f2',
  )
  expect(screen.getByRole('button', { name: 'Descargar la foto' })).toBeEnabled()
})

it('la pieza sin documentación se identifica por el RP, no por una oblea', async () => {
  abrir({ con_documentacion: false, oblea: null, habilitacion: 'no_aplica' })
  expect(await screen.findByText('No lleva: se identifica por el RP')).toBeInTheDocument()
})

it('sin permiso lo dice el servidor y no se muestra nada', async () => {
  stubApi({ 'GET /stock/piezas/x': () => jsonResponse(403, { message: 'No autorizado' }) })
  renderWithProviders(<PiezaPage />, {
    perfil: perfilDePrueba,
    path: '/stock/piezas/:pieza',
    entry: '/stock/piezas/x',
  })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
