import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import {
  conGuardia,
  corrida,
  sinElPermiso,
  sistema,
  tipoBuscador,
  tipoCasos,
  tipoPosiciones,
} from '../importacionDePrueba'
import { SubirPlanillaPage } from './SubirPlanillaPage'

const planilla = new File(['RP;Zona;Sector\n990001;A;1\n'], 'posiciones.csv', { type: 'text/csv' })

function montar() {
  return renderWithProviders(<SubirPlanillaPage />, {
    perfil: sistema,
    path: '/importacion',
    otherRoutes: { '/importacion/corridas/:uuid': <p>Vista previa abierta</p> },
  })
}

it('la planilla de posiciones se sube con su predio y abre la vista previa', async () => {
  const llamadas = stubApi({
    'GET /importacion/tipos': ok([tipoPosiciones, tipoCasos]),
    'POST /importacion/corridas': ok(corrida),
  })
  const { router } = montar()
  await userEvent.selectOptions(
    await screen.findByLabelText('Qué planilla es'),
    'Posiciones de los vehículos por sector',
  )
  expect(screen.getByText('rp · obligatoria')).toBeInTheDocument()
  expect(screen.queryByLabelText('Traer desde')).not.toBeInTheDocument()
  await userEvent.selectOptions(screen.getByLabelText('Predio'), 'Predio Ficticio Sur')
  await userEvent.upload(screen.getByLabelText('Archivo'), planilla)
  await userEvent.click(screen.getByRole('button', { name: 'Subir y ver la vista previa' }))
  expect(await screen.findByText('Vista previa abierta')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/importacion/corridas/corrida-1')
  expect(llamadas.find(({ clave }) => clave === 'POST /importacion/corridas')?.body).toEqual({
    tipo: 'posiciones_sector',
    archivo: 'posiciones.csv',
    ubicacion: 'lugar-loma',
  })
})

it('la planilla del buscador se ofrece con las demás y se sube igual, sin predio ni fecha', async () => {
  const llamadas = stubApi({
    'GET /importacion/tipos': ok([tipoPosiciones, tipoBuscador]),
    'POST /importacion/corridas': ok({
      ...corrida,
      tipo: 'planilla_buscador',
      tipo_nombre: 'Planilla del buscador',
    }),
  })
  montar()
  await userEvent.selectOptions(
    await screen.findByLabelText('Qué planilla es'),
    'Planilla del buscador',
  )
  expect(screen.getByText('rp · obligatoria')).toBeInTheDocument()
  expect(screen.getByText('pieza · obligatoria')).toBeInTheDocument()
  expect(screen.getByText('conservacion')).toBeInTheDocument()
  expect(screen.queryByLabelText('Predio')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Traer desde')).not.toBeInTheDocument()
  await userEvent.upload(
    screen.getByLabelText('Archivo'),
    new File(['RP;Pieza;Esta\n990001;Capot;si\n'], 'buscador.csv', { type: 'text/csv' }),
  )
  await userEvent.click(screen.getByRole('button', { name: 'Subir y ver la vista previa' }))
  expect(await screen.findByText('Vista previa abierta')).toBeInTheDocument()
  expect(llamadas.find(({ clave }) => clave === 'POST /importacion/corridas')?.body).toEqual({
    tipo: 'planilla_buscador',
    archivo: 'buscador.csv',
  })
})

it('una planilla de un predio no se manda sin elegir el predio', async () => {
  const llamadas = stubApi({ 'GET /importacion/tipos': ok([tipoPosiciones]) })
  montar()
  await userEvent.selectOptions(
    await screen.findByLabelText('Qué planilla es'),
    'Posiciones de los vehículos por sector',
  )
  await userEvent.upload(screen.getByLabelText('Archivo'), planilla)
  await userEvent.click(screen.getByRole('button', { name: 'Subir y ver la vista previa' }))
  expect(await screen.findByText('Elegí de qué predio es la planilla.')).toBeInTheDocument()
  expect(llamadas.some(({ clave }) => clave.startsWith('POST'))).toBe(false)
})

it('la planilla con fecha manda «Traer desde» y el rechazo del servidor se ve tal cual', async () => {
  const llamadas = stubApi({
    'GET /importacion/tipos': ok([tipoCasos]),
    'POST /importacion/corridas': () =>
      jsonResponse(422, {
        message: 'A la planilla le faltan las columnas: Alta 04d.',
        errors: { regla: 'columnas_faltantes' },
      }),
  })
  montar()
  await userEvent.selectOptions(
    await screen.findByLabelText('Qué planilla es'),
    'Casos y vehículos',
  )
  await userEvent.type(screen.getByLabelText('Traer desde'), '2026-01-01')
  await userEvent.upload(screen.getByLabelText('Archivo'), planilla)
  await userEvent.click(screen.getByRole('button', { name: 'Subir y ver la vista previa' }))
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'A la planilla le faltan las columnas: Alta 04d.',
  )
  expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
    tipo: 'cero4d_casos',
    archivo: 'posiciones.csv',
    desde: '2026-01-01',
  })
})

it('el error de un campo queda en su campo', async () => {
  stubApi({
    'GET /importacion/tipos': ok([tipoCasos]),
    'POST /importacion/corridas': () =>
      jsonResponse(422, {
        message: 'El archivo es demasiado grande.',
        errors: { archivo: ['El archivo es demasiado grande.'] },
      }),
  })
  montar()
  await userEvent.selectOptions(
    await screen.findByLabelText('Qué planilla es'),
    'Casos y vehículos',
  )
  await userEvent.upload(screen.getByLabelText('Archivo'), planilla)
  await userEvent.click(screen.getByRole('button', { name: 'Subir y ver la vista previa' }))
  expect(await screen.findByText('El archivo es demasiado grande.')).toBeInTheDocument()
  expect(screen.getByLabelText('Archivo')).toHaveAttribute('aria-invalid', 'true')
})

it('quien no tiene el permiso de importar no ve la herramienta ni pide nada', () => {
  const llamadas = stubApi({})
  renderWithProviders(conGuardia(<SubirPlanillaPage />), { perfil: sinElPermiso })
  expect(screen.getByText('No tenés permiso para ver esto')).toBeInTheDocument()
  expect(llamadas).toEqual([])
})

it('si el servidor dice que no, se ve que no tiene permiso', async () => {
  stubApi({
    'GET /importacion/tipos': () => jsonResponse(403, { message: 'No tenés permiso.' }),
  })
  montar()
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
