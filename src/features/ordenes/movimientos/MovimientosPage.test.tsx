import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { movimientoDePrueba, movimientoTomado } from './movimientoDePrueba'
import { MovimientosPage } from './MovimientosPage'

const abrir = (
  respuestas: Record<string, (llamada: LlamadaApi) => Response>,
  ...permisos: Permission[]
) => {
  const llamadas = stubApi(respuestas)
  renderWithProviders(<MovimientosPage />, { perfil: { ...perfilDePrueba, permisos } })
  return llamadas
}
const tomas = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => clave.startsWith('POST')).map(({ clave }) => clave)

it('lista los pedidos abiertos con su estado, de dónde a dónde, quién lo lleva y cuántas órdenes esperan', async () => {
  const llamadas = abrir(
    { 'GET /ordenes/movimientos': pagina([movimientoDePrueba, movimientoTomado]) },
    'ordenes.mover_vehiculo',
  )
  const sinTomar = within(await screen.findByRole('listitem', { name: 'RP 99001' }))
  expect(sinTomar.getByText('Sin tomar')).toBeInTheDocument()
  expect(sinTomar.getByText('Cliente esperando')).toBeInTheDocument()
  expect(sinTomar.getByText('Predio Ruta')).toBeInTheDocument()
  expect(sinTomar.getByText('Desarme exterior · Parque Industrial')).toBeInTheDocument()
  expect(sinTomar.getByText('Nadie todavía')).toBeInTheDocument()
  expect(sinTomar.getByText(/2 órdenes lo esperan · pedido hace 20 min/)).toBeInTheDocument()
  const tomado = within(screen.getByRole('listitem', { name: 'RP 99002' }))
  expect(tomado.getByText('Tomado')).toBeInTheDocument()
  expect(tomado.getByText('Solo la cabina')).toBeInTheDocument()
  expect(tomado.getByText('Gruista Prueba')).toBeInTheDocument()
  expect(tomado.getByText(/1 orden lo espera/)).toBeInTheDocument()
  // Lo que ya tiene responsable no se vuelve a tomar.
  expect(tomado.queryByRole('button')).toBeNull()
  expect(llamadas[0]?.query.get('estado')).toBe('abiertos')
})

it('con «Lo tomo» el pedido queda a su nombre y se dice lo que contestó el servidor', async () => {
  let tomado = false
  const llamadas = abrir(
    {
      'GET /ordenes/movimientos': () =>
        pagina([
          tomado
            ? {
                ...movimientoDePrueba,
                estado: 'tomado',
                estado_etiqueta: 'Tomado',
                responsable: { uuid: 'yo', nombre: 'Persona Prueba' },
                es_mio: true,
                se_puede_tomar: false,
              }
            : movimientoDePrueba,
        ])(),
      'POST /ordenes/movimientos/movimiento-1/tomar': () => {
        tomado = true
        return ok(movimientoDePrueba, 'El pedido es tuyo.')()
      },
    },
    'ordenes.mover_vehiculo',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Lo tomo: RP 99001' }))
  expect(await screen.findByText('El pedido es tuyo.')).toBeVisible()
  const fila = within(screen.getByRole('listitem', { name: 'RP 99001' }))
  expect(await fila.findByText('Persona Prueba (vos)')).toBeInTheDocument()
  expect(fila.queryByRole('button')).toBeNull()
  expect(tomas(llamadas)).toEqual(['POST /ordenes/movimientos/movimiento-1/tomar'])
})

it('si otro lo tomó antes, dice el motivo del servidor y vuelve a traer la lista', async () => {
  const llamadas = abrir(
    {
      'GET /ordenes/movimientos': pagina([movimientoDePrueba]),
      'POST /ordenes/movimientos/movimiento-1/tomar': () =>
        jsonResponse(422, {
          message: 'Ese pedido ya lo tomó otra persona.',
          errors: { regla: 'pedido_ya_tomado' },
        }),
    },
    'ordenes.mover_vehiculo',
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Lo tomo: RP 99001' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Ese pedido ya lo tomó otra persona.')
  expect(llamadas.filter(({ clave }) => clave === 'GET /ordenes/movimientos')).toHaveLength(2)
})

it('quien solo mira las órdenes ve los pedidos sin poder tomarlos, y los cerrados en su solapa', async () => {
  const llamadas = abrir(
    {
      'GET /ordenes/movimientos': (llamada) =>
        llamada.query.get('estado') === 'cerrados' ? pagina([])() : pagina([movimientoDePrueba])(),
    },
    'ordenes.ver_todas',
  )
  await screen.findByRole('listitem', { name: 'RP 99001' })
  expect(screen.queryByRole('button', { name: /Lo tomo/ })).toBeNull()
  await userEvent.click(screen.getByRole('tab', { name: 'Cerrados' }))
  expect(await screen.findByText('Todavía no se cerró ninguno')).toBeInTheDocument()
  expect(llamadas.at(-1)?.query.get('estado')).toBe('cerrados')
})

it('dice cuando no hay nada para mover y cuando la lista no se pudo traer', async () => {
  abrir({ 'GET /ordenes/movimientos': pagina([]) }, 'ordenes.mover_vehiculo')
  expect(await screen.findByText('No hay vehículos para mover')).toBeInTheDocument()
})

it('si el servidor no lo permite, lo dice', async () => {
  abrir(
    { 'GET /ordenes/movimientos': () => jsonResponse(403, { message: 'No.' }) },
    'ordenes.ver_todas',
  )
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
