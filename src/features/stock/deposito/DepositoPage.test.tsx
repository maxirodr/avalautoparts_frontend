import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { cabinaDePrueba, chasisDePrueba } from '../partido/partidoDePrueba'
import { depositoDePrueba, otraPiezaDePrueba, piezaDePrueba } from './depositoDePrueba'
import { DepositoPage } from './DepositoPage'

const con = (...permisos: Permission[]) => ({ ...perfilDePrueba, permisos })
const sinNada = pagina([])
const base = {
  'GET /stock/depositos': ok([depositoDePrueba]),
  'GET /stock/deposito/sueltas': pagina([piezaDePrueba, otraPiezaDePrueba]),
  'GET /stock/deposito/suc-centro/por-ubicar': sinNada,
}
const posts = (llamadas: readonly LlamadaApi[]) =>
  llamadas.filter(({ clave }) => clave.startsWith('POST'))

it('recibe juntas las piezas sueltas que se marcan y dice cuántas entraron', async () => {
  const llamadas = stubApi({
    ...base,
    'POST /stock/deposito/suc-centro/recepciones': ok({ recibidas: 2 }, 'Piezas recibidas: 2.'),
  })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  expect(await screen.findByText('Trabajás en Centro.')).toBeInTheDocument()
  const recibir = await screen.findByRole('button', { name: 'Recibir las marcadas' })
  expect(recibir).toBeDisabled()
  await userEvent.click(screen.getByLabelText('Marcar Óptica delantera izquierda'))
  await userEvent.click(screen.getByLabelText('Marcar Capot'))
  await userEvent.click(recibir)
  expect(await screen.findByText('Piezas recibidas: 2.')).toBeInTheDocument()
  expect(posts(llamadas).map(({ body }) => body)).toEqual([{ piezas: ['pieza-1', 'pieza-2'] }])
})

it('busca el lote de un vehículo por su RP y recibe de una vez lo que falta', async () => {
  const recibida = { ...otraPiezaDePrueba, recibida: true, donde: 'Centro' }
  const llamadas = stubApi({
    ...base,
    'GET /stock/deposito/lote': ok({
      caso_uuid: 'caso-1',
      rp: 99001,
      piezas: [piezaDePrueba, recibida],
    }),
    'POST /stock/deposito/suc-centro/recepciones': ok({ recibidas: 1 }, 'Pieza recibida.'),
  })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  await userEvent.click(await screen.findByRole('tab', { name: 'Lote de un vehículo' }))
  await userEvent.click(screen.getByRole('button', { name: 'Buscar el lote' }))
  expect(screen.getByText('Tipeá el RP del vehículo, solo números.')).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText('RP del vehículo'), '99001')
  await userEvent.click(screen.getByRole('button', { name: 'Buscar el lote' }))
  const lote = within(await screen.findByRole('list', { name: 'Lote del RP 99001' }))
  // Desde el lote se llega a las piezas del vehículo, que es donde se lo parte.
  expect(
    screen.getByRole('link', { name: 'Ver las piezas del vehículo y sus partes' }),
  ).toHaveAttribute('href', '/stock/vehiculos/caso-1')
  expect(within(lote.getByRole('listitem', { name: 'Capot' })).getByText('Recibida')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Recibir el lote' }))
  expect(await screen.findByText('Pieza recibida.')).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave.endsWith('/lote'))?.query.get('rp')).toBe('99001')
  expect(posts(llamadas).map(({ body }) => body)).toEqual([{ piezas: ['pieza-1'] }])
})

it('un RP que no existe muestra lo que contesta el servidor, al lado del campo', async () => {
  const mensaje = 'No hay un vehículo con ese RP.'
  stubApi({
    ...base,
    'GET /stock/deposito/lote': () =>
      jsonResponse(422, { message: mensaje, errors: { rp: [mensaje] } }),
  })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  await userEvent.click(await screen.findByRole('tab', { name: 'Lote de un vehículo' }))
  await userEvent.type(screen.getByLabelText('RP del vehículo'), '12{Enter}')
  expect(await screen.findByText(mensaje)).toBeInTheDocument()
})

it('quien solo mira ve las piezas, sin casilleros ni botones para cambiar nada', async () => {
  stubApi({ ...base, 'GET /stock/deposito/suc-centro/por-ubicar': pagina([piezaDePrueba]) })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.consultar_todo') })
  expect(await screen.findByRole('listitem', { name: 'Capot' })).toBeInTheDocument()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Recibir/ })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Por ubicar' }))
  const lista = within(await screen.findByRole('list', { name: 'Piezas por ubicar' }))
  expect(lista.queryByRole('button')).not.toBeInTheDocument()
})

it('quien solo pega obleas trabaja en el depósito de su sesión y ve lo que espera estantería', async () => {
  stubApi({
    'GET /stock/depositos': () => jsonResponse(403, { message: 'No tenés permiso.' }),
    'GET /stock/deposito/suc-centro/por-ubicar': pagina([piezaDePrueba]),
  })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.pegar_oblea') })
  expect(await screen.findByRole('button', { name: /Óptica delantera izquierda/ })).toBeVisible()
  expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Por ubicar'])
})

it('si la sesión no está en un depósito, pregunta en cuál se trabaja', async () => {
  stubApi({
    ...base,
    'GET /stock/depositos': ok([{ ...depositoDePrueba, uuid: 'dep-9', nombre: 'Ruta' }]),
  })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Depósito' }), 'Ruta')
  expect(await screen.findByText('Trabajás en Ruta.')).toBeInTheDocument()
})

it('dice cuando no hay nada, cuando ningún lugar guarda autopartes y cuando falla', async () => {
  stubApi({ ...base, 'GET /stock/deposito/sueltas': sinNada })
  const { unmount } = renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  expect(await screen.findByText('No hay piezas sueltas por recibir')).toBeInTheDocument()
  unmount()

  stubApi({ 'GET /stock/depositos': ok([]) })
  const vacio = renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  expect(await screen.findByText('Ninguna ubicación guarda autopartes')).toBeInTheDocument()
  vacio.unmount()

  stubApi({ 'GET /stock/depositos': () => jsonResponse(500, { message: 'No se pudo leer.' }) })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  expect(await screen.findByText('No se pudo leer.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
})

it('dar de alta una pieza se ofrece a quien recibe y ubica, y a nadie más', async () => {
  stubApi(base)
  const { unmount } = renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  await userEvent.click(await screen.findByRole('button', { name: 'Dar de alta una pieza' }))
  expect(screen.getByRole('dialog', { name: 'Dar de alta una pieza' })).toBeInTheDocument()
  unmount()

  stubApi(base)
  renderWithProviders(<DepositoPage />, {
    perfil: con('stock.pegar_oblea', 'stock.consultar_todo'),
  })
  await screen.findByText('No quedan piezas por ubicar en Centro')
  expect(screen.queryByRole('button', { name: /alta/i })).not.toBeInTheDocument()
})

it('los vehículos partidos se ven como una entrada por parte guardada, con su lugar', async () => {
  const llamadas = stubApi({
    ...base,
    'GET /stock/estructuras': pagina([chasisDePrueba, cabinaDePrueba]),
  })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.deposito') })
  await userEvent.click(await screen.findByRole('tab', { name: 'Vehículos partidos' }))
  const partes = within(await screen.findByRole('list', { name: 'Partes guardadas' }))
  const chasis = within(partes.getByRole('listitem', { name: 'Chasis · RP 99001' }))
  expect(chasis.getByRole('link', { name: 'Chasis · RP 99001' })).toHaveAttribute(
    'href',
    '/stock/vehiculos/caso-1',
  )
  expect(chasis.getByText('Volkswagen Amarok 2016 · Sin ubicar')).toBeInTheDocument()
  expect(chasis.getByText('1 pieza puesta')).toBeInTheDocument()
  expect(
    within(partes.getByRole('listitem', { name: 'Cabina · RP 99001' })).getByText(
      'Volkswagen Amarok 2016 · Zona B · Sector 1',
    ),
  ).toBeInTheDocument()
  expect(llamadas.some(({ clave }) => clave === 'GET /stock/estructuras')).toBe(true)
})

it('si no hay ningún vehículo partido, dice cómo se parte uno', async () => {
  stubApi({ ...base, 'GET /stock/estructuras': pagina([]) })
  renderWithProviders(<DepositoPage />, { perfil: con('stock.consultar_todo') })
  await userEvent.click(await screen.findByRole('tab', { name: 'Vehículos partidos' }))
  expect(await screen.findByText('No hay vehículos partidos')).toBeInTheDocument()
})
