import type { Permission } from '@/app/permissions/permission'
import { screen } from '@testing-library/react'
import { fichaDePrueba } from '@/features/stock/mostrador/stockDePrueba'
import { PiezaPage } from '@/features/stock/pages/PiezaPage'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'

const ENLACE = 'Consultar al buscador o pedir el desarme'

function abrirLaFicha(ficha: typeof fichaDePrueba, ...permisos: Permission[]) {
  stubApi({ 'GET /stock/piezas/pieza-1': ok(ficha) })
  return renderWithProviders(<PiezaPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/stock/piezas/:pieza',
    entry: '/stock/piezas/pieza-1',
  })
}

it('desde la ficha de una pieza puesta se va a consultarla o pedirla, con su vehículo y su pieza', async () => {
  abrirLaFicha(fichaDePrueba, 'stock.consultar', 'ordenes.consultar')
  expect(await screen.findByRole('link', { name: ENLACE })).toHaveAttribute(
    'href',
    '/ordenes/pedido?caso=caso-1&pieza=pieza-1',
  )
})

it('no se ofrece a quien no pide ni consulta, ni para la pieza que ya salió del vehículo', async () => {
  const sinPermiso = abrirLaFicha(fichaDePrueba, 'stock.consultar')
  await screen.findByRole('region', { name: 'Datos de la pieza' })
  expect(screen.queryByRole('link', { name: ENLACE })).not.toBeInTheDocument()
  sinPermiso.unmount()

  abrirLaFicha({ ...fichaDePrueba, situacion: 'en_estanteria' }, 'stock.consultar', 'ordenes.crear')
  await screen.findByRole('region', { name: 'Datos de la pieza' })
  expect(screen.queryByRole('link', { name: ENLACE })).not.toBeInTheDocument()
})
