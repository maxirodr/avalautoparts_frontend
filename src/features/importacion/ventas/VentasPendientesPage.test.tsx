import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { conGuardia, sinElPermiso, sistema } from '../importacionDePrueba'
import { VentasPendientesPage } from './VentasPendientesPage'

const venta = {
  uuid: 'venta-1',
  pieza: 'Alternador',
  rp: 990001,
  oblea: null,
  estado: 'pendiente',
  motivo: 'mas_de_una',
  motivo_texto: 'Coincide con más de una pieza: elegí cuál se vendió.',
  desde: '2026-12-29T10:00:00-03:00',
  candidatas: [
    { uuid: 'pieza-a', rp: 990001, estanteria: 'E1', disponible: true },
    { uuid: 'pieza-b', rp: 990001, estanteria: null, disponible: true },
    { uuid: 'pieza-c', rp: 990001, estanteria: 'E2', disponible: false },
  ],
}
const RESOLVER = 'POST /importacion/ventas-pendientes/venta-1/resolver'

const montar = () => renderWithProviders(<VentasPendientesPage />, { perfil: sistema })

it('se elige la pieza que se vendió entre las que coinciden y se descuenta esa', async () => {
  const llamadas = stubApi({
    'GET /importacion/ventas-pendientes': pagina([venta]),
    [RESOLVER]: ok({ ...venta, estado: 'resuelta' }, 'Listo: la pieza se descontó del stock.'),
  })
  montar()
  const tarjeta = within(await screen.findByRole('listitem', { name: 'Alternador · RP 990001' }))
  expect(tarjeta.getByText(venta.motivo_texto)).toBeInTheDocument()
  expect(tarjeta.getByLabelText(/Pieza 3 .* ya no está disponible/)).toBeDisabled()
  expect(tarjeta.getByRole('button', { name: 'Descontar la elegida' })).toBeDisabled()
  await userEvent.click(tarjeta.getByLabelText('Pieza 2 · RP 990001 · sin estantería'))
  await userEvent.click(tarjeta.getByRole('button', { name: 'Descontar la elegida' }))
  expect(await screen.findByText('Listo: la pieza se descontó del stock.')).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave === RESOLVER)?.body).toEqual({ pieza: 'pieza-b' })
})

it('«No es ninguna» pregunta antes y descarta la venta', async () => {
  const llamadas = stubApi({
    'GET /importacion/ventas-pendientes': pagina([venta]),
    [RESOLVER]: ok({ ...venta, estado: 'descartada' }, 'Venta descartada.'),
  })
  montar()
  await userEvent.click(await screen.findByRole('button', { name: 'No es ninguna' }))
  const pregunta = screen.getByRole('dialog', { name: 'Descartar la venta' })
  await userEvent.click(within(pregunta).getByRole('button', { name: 'Sí, descartar' }))
  expect(await screen.findByText('Venta descartada.')).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave === RESOLVER)?.body).toEqual({ descartar: true })
})

it('si otra persona ya la resolvió, se ve el mensaje real del servidor', async () => {
  stubApi({
    'GET /importacion/ventas-pendientes': pagina([venta]),
    [RESOLVER]: () =>
      jsonResponse(422, {
        message: 'Esa venta ya no está pendiente.',
        errors: { regla: 'venta_ya_resuelta' },
      }),
  })
  montar()
  await userEvent.click(await screen.findByLabelText(/Pieza 1/))
  await userEvent.click(screen.getByRole('button', { name: 'Descontar la elegida' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Esa venta ya no está pendiente.')
})

it('sin ventas para resolver lo dice', async () => {
  stubApi({ 'GET /importacion/ventas-pendientes': pagina([]) })
  montar()
  expect(await screen.findByText('No hay ventas para resolver')).toBeInTheDocument()
})

it('quien no tiene el permiso de importar no ve las ventas para resolver', () => {
  const llamadas = stubApi({})
  renderWithProviders(conGuardia(<VentasPendientesPage />), { perfil: sinElPermiso })
  expect(screen.getByText('No tenés permiso para ver esto')).toBeInTheDocument()
  expect(llamadas).toEqual([])
})
