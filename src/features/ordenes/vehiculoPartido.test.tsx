import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { movimientoTomado } from './movimientos/movimientoDePrueba'
import { MovimientosPage } from './movimientos/MovimientosPage'
import { OrdenPage } from './orden/OrdenPage'
import { desarmador, ordenDePrueba, trabajoDePrueba } from './ordenesDePrueba'
import { abrir as abrirElPedido, enviar } from './pedido/abrirElPedido'
import { capotParaPedir, motorParaPedir, opcionesDePrueba } from './pedido/pedidoDePrueba'
import { TableroPage } from './tablero/TableroPage'
import { TrabajoDelDiaPage } from './trabajo/TrabajoDelDiaPage'

/** La pieza sigue puesta en la cabina, que está guardada aparte del chasis. */
const enLaCabina = {
  ...ordenDePrueba,
  parte: 'cabina' as const,
  vehiculo: { ...ordenDePrueba.vehiculo, caso_uuid: 'caso-1', donde_esta: 'Centro · Al fondo' },
}
const DONDE = 'En la cabina · Centro · Al fondo'

it('el pedido dice en qué parte del vehículo partido está cada pieza y dónde está esa parte', async () => {
  abrirElPedido({
    'GET /ordenes/pedido/opciones': ok({
      ...opcionesDePrueba,
      piezas: [
        { ...capotParaPedir, parte: 'cabina', donde_esta: 'Centro · Al fondo' },
        { ...motorParaPedir, parte: 'chasis', donde_esta: 'Zona C · Sector 2' },
      ],
    }),
  })
  const sobre = within(await screen.findByRole('group', { name: 'Sobre esta pieza' }))
  expect(sobre.getByText(DONDE)).toBeInTheDocument()
  const piezas = within(screen.getByLabelText('Pieza que se pide'))
  expect(piezas.getByRole('option', { name: 'Capot · En la cabina' })).toBeInTheDocument()
  expect(
    piezas.getByRole('option', { name: 'Motor semiarmado · En el chasis' }),
  ).toBeInTheDocument()
})

it('si el vehículo ya está marcado para compactar, el pedido muestra el motivo del servidor', async () => {
  const motivo =
    'Ese vehículo ya está marcado listo para compactar: salió de la lista de los que se desarman.'
  abrirElPedido({
    'POST /ordenes': () =>
      jsonResponse(422, { message: motivo, errors: { regla: 'vehiculo_para_compactar' } }),
  })
  await screen.findByRole('group', { name: 'Sobre esta pieza' })
  await enviar()
  expect(await screen.findByText(motivo)).toBeVisible()
  expect(screen.queryByRole('region', { name: 'Pedido cargado' })).toBeNull()
})

it('el tablero muestra la parte junto al lugar de la orden', async () => {
  stubApi({ 'GET /ordenes': pagina([enLaCabina]) })
  renderWithProviders(<TableroPage />, {
    perfil: { ...perfilDePrueba, permisos: ['ordenes.ver_propias'] },
  })
  expect(
    within(await screen.findByRole('row', { name: /RP 99001/ })).getByText(DONDE),
  ).toBeVisible()
})

it('«Mi trabajo de hoy» manda al desarmador a la parte que tiene la pieza', async () => {
  stubApi({
    'GET /ordenes/trabajo-del-dia': ok({ ...trabajoDePrueba, ordenes: [enLaCabina], en_curso: [] }),
  })
  renderWithProviders(<TrabajoDelDiaPage />, {
    perfil: { ...perfilDePrueba, uuid: desarmador.uuid, permisos: ['ordenes.trabajar'] },
  })
  const orden = within(await screen.findByRole('listitem', { name: 'RP 99001 Capot' }))
  expect(orden.getByText(DONDE)).toBeVisible()
})

it('la orden sola dice en qué parte está la pieza', async () => {
  stubApi({ 'GET /ordenes/orden-1': ok(enLaCabina) })
  renderWithProviders(<OrdenPage />, {
    perfil: { ...perfilDePrueba, permisos: ['ordenes.ver_propias'] },
    path: '/ordenes/ver/:orden',
    entry: '/ordenes/ver/orden-1',
  })
  expect(await screen.findByText(`Dónde está: ${DONDE}`)).toBeVisible()
})

it('el pedido a las grúas dice qué parte hay que mover y si lo mandaron al desarme de interior', async () => {
  stubApi({
    'GET /ordenes/movimientos': pagina([{ ...movimientoTomado, mandado_a_desarmar: true }]),
  })
  renderWithProviders(<MovimientosPage />, {
    perfil: { ...perfilDePrueba, permisos: ['ordenes.mover_vehiculo'] },
  })
  const pedido = within(await screen.findByRole('listitem', { name: 'RP 99002' }))
  expect(pedido.getByText('Solo la cabina')).toBeVisible()
  expect(pedido.getByText('Mandado al desarme de interior')).toBeVisible()
  await userEvent.click(screen.getByRole('tab', { name: 'Cerrados' }))
})
