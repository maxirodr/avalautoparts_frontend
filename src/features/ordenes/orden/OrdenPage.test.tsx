import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { ordenDePrueba, ordenEsperandoElAuto, ordenRechazada } from '../ordenesDePrueba'
import { OrdenPage } from './OrdenPage'

const abrir = (respuesta: () => Response, permisos: Permission[] = ['ordenes.ver_propias']) => {
  stubApi({ 'GET /ordenes/orden-1': respuesta })
  return renderWithProviders(<OrdenPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/ordenes/ver/:orden',
    entry: '/ordenes/ver/orden-1',
  })
}

it('muestra la orden con la palabra del servidor para su estado, quién la pidió y quién la tiene', async () => {
  abrir(ok(ordenDePrueba))
  expect(await screen.findByRole('heading', { name: 'Capot' })).toBeVisible()
  const vehiculo = within(screen.getByRole('region', { name: 'Vehículo' }))
  expect(vehiculo.getByText('RP 99001')).toBeVisible()
  expect(vehiculo.getByText('Dónde está: Parque Industrial · D-2')).toBeVisible()
  const estado = within(screen.getByRole('region', { name: 'Estado de la orden' }))
  expect(estado.getByText('Pedida')).toBeVisible()
  expect(estado.getByText('Cliente esperando')).toBeVisible()
  expect(screen.getByText('SIN LA TRABA')).toBeVisible()
  expect(screen.getByText(/^Vendedora de Prueba · hace /)).toBeVisible()
  expect(screen.getByText('Sin tomar')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Todas las órdenes' })).toHaveAttribute(
    'href',
    '/ordenes',
  )
  expect(screen.queryByRole('region', { name: 'Autorizaciones que espera' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Pedido a las grúas' })).toBeNull()
})

it('la que espera una autorización dice cuál y lleva a su pedido; quien solo autoriza no ve el tablero', async () => {
  abrir(ok(ordenRechazada), ['stock.aprobar_ajuste'])
  const espera = within(await screen.findByRole('region', { name: 'Autorizaciones que espera' }))
  expect(espera.getByText(/Corregir el stock por un rechazo/)).toBeVisible()
  expect(espera.getByRole('link', { name: 'Ver el pedido de autorización' })).toHaveAttribute(
    'href',
    '/autorizaciones/autorizacion-1',
  )
  const estado = within(screen.getByRole('region', { name: 'Estado de la orden' }))
  expect(estado.getByText('La pieza estaba rota: «Está doblado en el lomo.»')).toBeVisible()
  expect(estado.getByText('Corrige el stock · espera aprobación')).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Todas las órdenes' })).toBeNull()
})

it('la que espera el auto muestra su pedido a las grúas, con el estado y el responsable', async () => {
  abrir(ok(ordenEsperandoElAuto))
  const pedido = within(await screen.findByRole('region', { name: 'Pedido a las grúas' }))
  expect(pedido.getByText('Pedido a las grúas: Tomado')).toBeVisible()
  expect(pedido.getByText(/lo lleva Gruero de Prueba/)).toBeVisible()
  // La lista de pedidos es de quien mueve los vehículos o mira todas las órdenes.
  expect(pedido.queryByRole('link')).toBeNull()
})

it('quien mueve los vehículos llega desde la orden a los pedidos a las grúas', async () => {
  abrir(ok(ordenEsperandoElAuto), ['ordenes.ver_todas'])
  const pedido = within(await screen.findByRole('region', { name: 'Pedido a las grúas' }))
  expect(pedido.getByRole('link', { name: 'Ver los pedidos a las grúas' })).toHaveAttribute(
    'href',
    '/ordenes/movimientos',
  )
})

it('el pedido a las grúas que nadie tomó lo dice', async () => {
  abrir(
    ok({
      ...ordenEsperandoElAuto,
      movimiento: {
        ...ordenEsperandoElAuto.movimiento,
        estado: 'pendiente',
        estado_etiqueta: 'Pendiente',
        responsable: null,
        tomado_at: null,
      },
    }),
  )
  const pedido = within(await screen.findByRole('region', { name: 'Pedido a las grúas' }))
  expect(pedido.getByText('Pedido a las grúas: Pendiente')).toBeVisible()
  expect(pedido.getByText(/todavía nadie se hizo cargo/)).toBeVisible()
})

it('dice cuando la orden no existe o no le toca, cuando falla y cuando no tiene permiso', async () => {
  const ajena = abrir(() => jsonResponse(404, { message: 'No encontramos esa orden.' }))
  expect(await screen.findByText('No encontramos esa orden.')).toBeInTheDocument()
  ajena.unmount()
  const rota = abrir(() => jsonResponse(500, { message: 'Se cayó.' }))
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  rota.unmount()
  abrir(() => jsonResponse(403, { message: 'No.' }))
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
