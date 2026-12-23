import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { SugeridasDelVehiculoPage } from './SugeridasDelVehiculoPage'

const sugeridas = {
  vehiculo: {
    uuid: 'caso-1',
    rp: 99001,
    dominio: 'ZZ999ZZ',
    marca: 'Volkswagen',
    modelo: 'Amarok',
    anio: 2016,
    ubicacion: 'Parque Industrial · D-2',
    fotos: [],
  },
  piezas: [
    { uuid: 'p-1', nombre: 'Capot', con_documentacion: true },
    { uuid: 'p-2', nombre: 'Faro derecho', con_documentacion: true },
    { uuid: 'p-3', nombre: 'Alternador', con_documentacion: true },
  ],
}

function abrir(
  extra: Parameters<typeof stubApi>[0] = {},
  permisos: `${string}.${string}`[] = ['stock.confirmar_pieza'],
) {
  const llamadas = stubApi({
    'GET /stock/vehiculos/caso-1/piezas-sugeridas': ok(sugeridas),
    ...extra,
  })
  renderWithProviders(<SugeridasDelVehiculoPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/stock/piezas-sugeridas/:caso',
    entry: '/stock/piezas-sugeridas/caso-1',
  })
  return llamadas
}
const pieza = async (nombre: string) =>
  within(await screen.findByRole('listitem', { name: nombre }))

it('una tanda manda solo lo que se marcó; lo demás sigue sugerido', async () => {
  const llamadas = abrir({
    'POST /stock/vehiculos/caso-1/confirmaciones': ok({ revisadas: 2 }),
  })
  const capot = await pieza('Capot')
  expect(screen.getByRole('button', { name: 'Marcá lo que revisaste' })).toBeDisabled()
  await userEvent.click(capot.getByRole('button', { name: 'Está' }))
  await userEvent.click(capot.getByRole('button', { name: 'Bueno' }))
  await userEvent.click((await pieza('Faro derecho')).getByRole('button', { name: 'No está' }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar 2 piezas de 3' }))

  expect(await screen.findByText('Revisaste 2 piezas.')).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
    piezas: [
      { uuid: 'p-1', resultado: 'confirmada', estado_conservacion: 'bueno' },
      { uuid: 'p-2', resultado: 'descartada' },
    ],
  })
})

it('tocar de nuevo la misma respuesta la desmarca', async () => {
  abrir()
  const capot = await pieza('Capot')
  await userEvent.click(capot.getByRole('button', { name: 'Está' }))
  await userEvent.click(capot.getByRole('button', { name: 'Está' }))
  expect(screen.getByRole('button', { name: 'Marcá lo que revisaste' })).toBeDisabled()
})

it('si el servidor no la acepta, lo dice y no se pierde lo marcado', async () => {
  const message = 'Otra persona ya revisó una de estas piezas. Volvé a abrir el vehículo.'
  abrir({
    'POST /stock/vehiculos/caso-1/confirmaciones': () => jsonResponse(422, { message, errors: {} }),
  })
  await userEvent.click((await pieza('Capot')).getByRole('button', { name: 'Está' }))
  await userEvent.click(screen.getByRole('button', { name: 'Guardar 1 pieza de 3' }))
  expect(await screen.findByText(message)).toBeInTheDocument()
  expect((await pieza('Capot')).getByRole('button', { name: 'Está' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

it('quien solo mira ve qué falta confirmar, sin los botones que lo confirman', async () => {
  abrir({}, ['stock.consultar_todo'])
  const lista = within(await screen.findByRole('list', { name: 'Piezas a confirmar' }))
  expect(lista.getByText('Capot')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Piezas sugeridas' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Está' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^(Guardar|Marcá)/ })).not.toBeInTheDocument()
})
