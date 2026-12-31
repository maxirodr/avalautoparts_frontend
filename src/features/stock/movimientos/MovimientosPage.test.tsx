import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { MovimientosPage } from './MovimientosPage'
import { LUGARES_DE_PRUEBA, remitoDePrueba, remitoDespachado } from './remitoDePrueba'

const con = (...permisos: Permission[]) => ({ ...perfilDePrueba, permisos })
const base = {
  'GET /stock/remitos/opciones': ok(LUGARES_DE_PRUEBA),
  'GET /stock/remitos': pagina([remitoDePrueba, remitoDespachado]),
}
const consultas = (llamadas: readonly { clave: string; query: URLSearchParams }[]) =>
  llamadas.filter(({ clave }) => clave === 'GET /stock/remitos').map(({ query }) => `${query}`)

it('quien mueve empieza por lo que sale de su lugar y puede armar un remito', async () => {
  const llamadas = stubApi(base)
  renderWithProviders(<MovimientosPage />, { perfil: con('stock.mover') })
  const lista = within(await screen.findByRole('list', { name: 'Remitos internos' }))
  expect(lista.getByRole('link', { name: /En preparación.*Centro → Ruta.*2 piezas/ })).toBeVisible()
  expect(lista.getByRole('link', { name: /RI-0007.*Despachado/ })).toHaveAttribute(
    'href',
    '/stock/movimientos/rem-1',
  )
  expect(screen.getByRole('link', { name: 'Armar un remito' })).toHaveAttribute(
    'href',
    '/stock/movimientos/nuevo',
  )
  expect(consultas(llamadas)).toEqual(['ubicacion=suc-centro&direccion=salen&page=1'])

  await userEvent.selectOptions(screen.getByLabelText('Qué remitos'), 'Los que llegan ahí')
  await userEvent.selectOptions(screen.getByLabelText('Lugar'), 'Todos los lugares')
  await screen.findByRole('list', { name: 'Remitos internos' })
  expect(consultas(llamadas).slice(1)).toEqual([
    'ubicacion=suc-centro&direccion=llegan&page=1',
    'page=1',
  ])
})

it('quien solo recibe empieza por lo que llega a su lugar y no arma remitos', async () => {
  const llamadas = stubApi(base)
  renderWithProviders(<MovimientosPage />, { perfil: con('stock.recibir_movimiento') })
  await screen.findByRole('list', { name: 'Remitos internos' })
  expect(consultas(llamadas)).toEqual(['ubicacion=suc-centro&direccion=llegan&page=1'])
  expect(screen.queryByRole('link', { name: 'Armar un remito' })).not.toBeInTheDocument()
})

it('quien solo mira ve los de todos los lugares, sin nada para armar', async () => {
  const llamadas = stubApi(base)
  renderWithProviders(<MovimientosPage />, { perfil: con('stock.consultar_todo') })
  await screen.findByRole('list', { name: 'Remitos internos' })
  expect(consultas(llamadas)).toEqual(['page=1'])
  expect(screen.queryByRole('link', { name: 'Armar un remito' })).not.toBeInTheDocument()
})

it('dice cuando no hay remitos, cuando falla y cuando el servidor no lo permite', async () => {
  stubApi({ ...base, 'GET /stock/remitos': pagina([]) })
  const vacio = renderWithProviders(<MovimientosPage />, { perfil: con('stock.mover') })
  expect(await screen.findByText('No hay remitos para mostrar')).toBeInTheDocument()
  vacio.unmount()

  stubApi({
    ...base,
    'GET /stock/remitos': () => jsonResponse(500, { message: 'No se pudo leer.' }),
  })
  const roto = renderWithProviders(<MovimientosPage />, { perfil: con('stock.mover') })
  expect(await screen.findByText('No se pudo leer.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
  roto.unmount()

  stubApi({ 'GET /stock/remitos/opciones': () => jsonResponse(403, { message: 'No.' }) })
  renderWithProviders(<MovimientosPage />, { perfil: con('stock.mover') })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
