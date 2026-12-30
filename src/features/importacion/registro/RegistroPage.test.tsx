import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { pagina, stubApi } from '@/test/stubApi'
import { conGuardia, corrida, sinElPermiso, sistema } from '../importacionDePrueba'
import { RegistroPage } from './RegistroPage'

const montar = () =>
  renderWithProviders(<RegistroPage />, {
    perfil: sistema,
    path: '/importacion/corridas',
    otherRoutes: { '/importacion/corridas/:uuid': <p>Vista previa abierta</p> },
  })

it('cada corrida dice su estado en palabras y abre su vista previa', async () => {
  stubApi({ 'GET /importacion/corridas': pagina([corrida]) })
  const { router } = montar()
  const tabla = within(await screen.findByRole('table', { name: 'Corridas de importación' }))
  expect(tabla.getByText('Con filas para revisar')).toBeInTheDocument()
  expect(tabla.getByText('3 leídas · 2 entran · 1 para revisar')).toBeInTheDocument()
  await userEvent.click(tabla.getByRole('link', { name: /posiciones-norte\.csv/ }))
  expect(await screen.findByText('Vista previa abierta')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/importacion/corridas/corrida-1')
})

it('sin corridas dice que todavía no se subió ninguna planilla', async () => {
  stubApi({ 'GET /importacion/corridas': pagina([]) })
  montar()
  expect(await screen.findByText('Todavía no se subió ninguna planilla')).toBeInTheDocument()
})

it('si falla, muestra el mensaje real y deja reintentar', async () => {
  stubApi({
    'GET /importacion/corridas': () => jsonResponse(500, { message: 'Se cortó la base.' }),
  })
  montar()
  expect(await screen.findByText('Se cortó la base.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /reintentar/i })).toBeInTheDocument()
})

it('quien no tiene el permiso de importar no ve el registro', () => {
  const llamadas = stubApi({})
  renderWithProviders(conGuardia(<RegistroPage />), { perfil: sinElPermiso })
  expect(screen.getByText('No tenés permiso para ver esto')).toBeInTheDocument()
  expect(llamadas).toEqual([])
})
