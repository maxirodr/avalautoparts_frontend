import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { FichaDePieza } from '../api/stockApi'
import { fichaDePrueba } from '../mostrador/stockDePrueba'
import { PiezaPage } from './PiezaPage'

function abrir(cambios: Partial<FichaDePieza> = {}, permisos = perfilDePrueba.permisos) {
  stubApi({ 'GET /stock/piezas/pieza-1': ok({ ...fichaDePrueba, ...cambios }) })
  renderWithProviders(<PiezaPage />, {
    perfil: { ...perfilDePrueba, permisos },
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

it('la pieza puesta en una parte del vehículo partido dice en cuál, y se pide como la que sigue en el vehículo', async () => {
  abrir({ grupo: 'cabina', donde: 'estructura', ubicacion: 'Cabina · Zona B · Sector 1' }, [
    'stock.consultar',
    'ordenes.crear',
  ])
  const datos = within(await screen.findByRole('region', { name: 'Datos de la pieza' }))
  expect(datos.getByText('En la cabina')).toBeInTheDocument()
  expect(datos.getByText('En el vehículo')).toBeInTheDocument()
  expect(datos.getByText('Cabina · Zona B · Sector 1')).toBeInTheDocument()
  expect(
    screen.getByRole('link', { name: 'Consultar al buscador o pedir el desarme' }),
  ).toHaveAttribute('href', '/ordenes/pedido?caso=caso-1&pieza=pieza-1')
  expect(
    screen.getByRole('link', { name: 'Ver todas las piezas de este vehículo' }),
  ).toHaveAttribute('href', '/stock/vehiculos/caso-1')
})

it('la suelta no aclara grupo, y sin permiso de stock no se ofrece ver el vehículo', async () => {
  abrir({ situacion: 'en_estanteria', donde: 'estanteria' }, ['ordenes.crear'])
  const datos = within(await screen.findByRole('region', { name: 'Datos de la pieza' }))
  expect(datos.queryByText(/En el chasis|En la cabina/)).toBeNull()
  expect(screen.queryByRole('link', { name: 'Ver todas las piezas de este vehículo' })).toBeNull()
  // Ya está en la estantería: no hay nada que pedirle al predio.
  expect(screen.queryByRole('link', { name: /pedir el desarme/ })).toBeNull()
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
