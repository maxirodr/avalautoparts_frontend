import type { Permission } from '@/app/permissions/permission'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { otraPiezaDePrueba, piezaDePrueba } from '../deposito/depositoDePrueba'
import { ArmarRemitoPage } from './ArmarRemitoPage'
import { LUGARES_DE_PRUEBA, remitoDePrueba } from './remitoDePrueba'

const permisos: Permission[] = ['stock.mover']
const perfil = { ...perfilDePrueba, permisos }
const base = {
  'GET /stock/remitos/opciones': ok(LUGARES_DE_PRUEBA),
  'GET /stock/remitos/piezas-para-mover': ({ query }: LlamadaApi) =>
    ok(query.get('rp') === '99002' ? [otraPiezaDePrueba] : [piezaDePrueba, otraPiezaDePrueba])(),
}
const abrir = () =>
  renderWithProviders(<ArmarRemitoPage />, {
    perfil,
    otherRoutes: { '/stock/movimientos/rem-1': <p>El remito armado</p> },
  })
const armar = () => userEvent.click(screen.getByRole('button', { name: 'Armar el remito' }))

it('arma el remito desde el lugar de la sesión con las piezas marcadas y lo abre', async () => {
  const llamadas = stubApi({
    ...base,
    'POST /stock/remitos': () =>
      jsonResponse(201, { data: remitoDePrueba, message: 'Remito armado.' }),
  })
  abrir()
  expect(await screen.findByLabelText('Sale de')).toHaveValue('suc-centro')
  // No se manda a sí mismo: el origen no está entre los destinos.
  expect(
    within(screen.getByLabelText('Va a')).queryByRole('option', { name: 'Centro' }),
  ).not.toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Va a'), 'Ruta')
  await userEvent.click(await screen.findByLabelText('Marcar Óptica delantera izquierda'))
  await userEvent.click(screen.getByLabelText('Marcar Capot'))
  expect(screen.getByText('2 piezas marcadas')).toBeInTheDocument()
  await armar()

  expect(await screen.findByText('El remito armado')).toBeInTheDocument()
  const alta = llamadas.find(({ clave }) => clave === 'POST /stock/remitos')
  expect(alta?.body).toMatchObject({
    origen: 'suc-centro',
    destino: 'suc-ruta',
    piezas: ['pieza-1', 'pieza-2'],
  })
  expect(
    llamadas.find(({ clave }) => clave.endsWith('piezas-para-mover'))?.query.get('origen'),
  ).toBe('suc-centro')
})

it('sin destino o sin piezas no manda nada y dice qué falta', async () => {
  const llamadas = stubApi(base)
  abrir()
  await screen.findByLabelText('Marcar Capot')
  await armar()
  expect(screen.getByText('Elegí a dónde va.')).toBeInTheDocument()
  expect(screen.getByText('Marcá al menos una pieza.')).toBeInTheDocument()
  expect(llamadas.filter(({ clave }) => clave.startsWith('POST'))).toEqual([])
})

it('lo marcado sigue a la vista al buscar las piezas de otro vehículo por su RP', async () => {
  stubApi(base)
  abrir()
  await userEvent.click(await screen.findByLabelText('Marcar Óptica delantera izquierda'))
  await userEvent.type(screen.getByLabelText('RP del vehículo (opcional)'), 'abc{Enter}')
  expect(screen.getByText('Tipeá el RP del vehículo, solo números.')).toBeInTheDocument()
  await userEvent.clear(screen.getByLabelText('RP del vehículo (opcional)'))
  await userEvent.type(screen.getByLabelText('RP del vehículo (opcional)'), '99002{Enter}')
  expect(await screen.findByLabelText('Marcar Capot')).not.toBeChecked()
  expect(screen.getByLabelText('Marcar Óptica delantera izquierda')).toBeChecked()
})

it('la pieza que ya va en otro remito se explica con lo que contesta el servidor', async () => {
  const mensaje = 'Una de las piezas ya está en otro remito que todavía no llegó.'
  stubApi({
    ...base,
    'POST /stock/remitos': () =>
      jsonResponse(422, { message: mensaje, errors: { regla: 'pieza_en_otro_remito' } }),
  })
  abrir()
  await userEvent.selectOptions(await screen.findByLabelText('Va a'), 'Ruta')
  await userEvent.click(await screen.findByLabelText('Marcar Capot'))
  await armar()
  expect(await screen.findByText(mensaje)).toBeInTheDocument()
})
