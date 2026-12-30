import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import {
  conGuardia,
  corrida,
  filaRechazada,
  filaValida,
  sinElPermiso,
  sistema,
} from '../importacionDePrueba'
import { VistaPreviaPage } from './VistaPreviaPage'

const RUTA = '/importacion/corridas/corrida-1'
const aplicada = {
  ...corrida,
  estado: 'aplicada',
  se_puede_confirmar: false,
  aplicada_at: '2026-12-29T14:00:00-03:00',
}

const montar = () =>
  renderWithProviders(<VistaPreviaPage />, {
    perfil: sistema,
    path: '/importacion/corridas/:uuid',
    entry: RUTA,
  })

it('muestra cuántas filas entran, cuáles hay que revisar y por qué, con el detalle de cada fila', async () => {
  stubApi({
    [`GET ${RUTA}`]: ok(corrida),
    [`GET ${RUTA}/filas`]: pagina([filaValida, filaRechazada]),
  })
  montar()
  const conteos = within(await screen.findByLabelText('Resumen de la planilla'))
  expect(conteos.getByText('Para revisar').nextSibling).toHaveTextContent('1')
  expect(screen.getByText('«zona» no es válido: 1 fila')).toBeInTheDocument()
  const filas = within(await screen.findByRole('table', { name: 'Filas de la planilla' }))
  expect(filas.getByText('"zona" no es válido: se espera la letra de la zona.')).toBeInTheDocument()
  expect(filas.getByText('RP: 990002 · Zona: A · Sector: 1')).toBeInTheDocument()
})

it('las salteadas se explican: son más viejas que la fecha elegida, no errores', async () => {
  stubApi({
    [`GET ${RUTA}`]: ok({ ...corrida, filas: { ...corrida.filas, salteadas: 4 } }),
    [`GET ${RUTA}/filas`]: pagina([]),
  })
  montar()
  expect(await screen.findByText(/más viejas que la fecha elegida/)).toBeInTheDocument()
})

it('filtra las filas por lo que pasó con ellas', async () => {
  const llamadas = stubApi({
    [`GET ${RUTA}`]: ok(corrida),
    [`GET ${RUTA}/filas`]: pagina([filaRechazada]),
  })
  montar()
  await userEvent.click(await screen.findByRole('button', { name: 'Para revisar' }))
  await vi.waitFor(() => {
    expect(llamadas.at(-1)?.query.get('estado')).toBe('error')
  })
  expect(screen.getByRole('button', { name: 'Para revisar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})

it('confirmar la importación pregunta antes y muestra el resultado de la carga', async () => {
  const llamadas = stubApi({
    [`GET ${RUTA}`]: ok(corrida),
    [`GET ${RUTA}/filas`]: pagina([filaValida]),
    [`POST ${RUTA}/aplicar`]: ok(aplicada, 'Importación confirmada.'),
  })
  montar()
  await userEvent.click(await screen.findByRole('button', { name: 'Confirmar la importación' }))
  const pregunta = screen.getByRole('dialog', { name: 'Confirmar la importación' })
  expect(pregunta).toHaveTextContent('Se cargan 2 filas. 1 fila para revisar no se cargan')
  await userEvent.click(within(pregunta).getByRole('button', { name: 'Sí, cargar' }))
  expect(await screen.findByText('Importación confirmada.')).toBeInTheDocument()
  expect(screen.getByText('Cargada')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Confirmar la importación' })).not.toBeInTheDocument()
  expect(llamadas.filter(({ clave }) => clave === `POST ${RUTA}/aplicar`)).toHaveLength(1)
})

it('si el servidor no deja confirmar, el motivo real queda en la ventana', async () => {
  stubApi({
    [`GET ${RUTA}`]: ok(corrida),
    [`GET ${RUTA}/filas`]: pagina([]),
    [`POST ${RUTA}/aplicar`]: () =>
      jsonResponse(422, {
        message: 'Esta planilla todavía no se puede cargar.',
        errors: { regla: 'destino_no_disponible' },
      }),
  })
  montar()
  await userEvent.click(await screen.findByRole('button', { name: 'Confirmar la importación' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sí, cargar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Esta planilla todavía no se puede cargar.',
  )
})

it('una corrida ya cargada no ofrece confirmar de nuevo', async () => {
  stubApi({ [`GET ${RUTA}`]: ok(aplicada), [`GET ${RUTA}/filas`]: pagina([]) })
  montar()
  expect(await screen.findByText('Cargada')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Confirmar la importación' })).not.toBeInTheDocument()
  expect(
    screen.getByRole('button', { name: 'Descargar el informe de errores' }),
  ).toBeInTheDocument()
})

it('quien no tiene el permiso de importar no abre la vista previa', () => {
  const llamadas = stubApi({})
  renderWithProviders(conGuardia(<VistaPreviaPage />), {
    perfil: sinElPermiso,
    path: '/importacion/corridas/:uuid',
    entry: RUTA,
  })
  expect(screen.getByText('No tenés permiso para ver esto')).toBeInTheDocument()
  expect(llamadas).toEqual([])
})
