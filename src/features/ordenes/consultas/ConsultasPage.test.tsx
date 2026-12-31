import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { pagina, stubApi, type LlamadaApi } from '@/test/stubApi'
import { consultaDePrueba, consultaRespondida } from '../ordenesDePrueba'
import { ConsultasPage } from './ConsultasPage'

const perfil = { ...perfilDePrueba, permisos: ['ordenes.consultar' as const] }
const enLista = (consulta: typeof consultaDePrueba) => ({ ...consulta, mensajes: null })
const base = {
  'GET /ordenes/consultas': ({ query }: LlamadaApi) =>
    pagina(
      query.get('estado') === 'abierta'
        ? [enLista(consultaDePrueba)]
        : [enLista({ ...consultaRespondida, uuid: 'consulta-2' })],
    )(),
}

it('lista las que esperan respuesta y abre el hilo de cada una', async () => {
  stubApi(base)
  const { router } = renderWithProviders(<ConsultasPage />, {
    perfil,
    path: '/ordenes/consultas',
    otherRoutes: { '/ordenes/consultas/:consulta': <p>El hilo</p> },
  })
  const consulta = within(await screen.findByRole('listitem', { name: 'Estéreo' }))
  expect(consulta.getByText('RP 99001')).toBeInTheDocument()
  expect(consulta.getByText('Esperando respuesta')).toBeInTheDocument()
  expect(consulta.getByText(/Volkswagen Amarok 2016 · Parque Industrial · D-2/)).toBeVisible()
  expect(consulta.getByText(/«Un cliente pregunta por el estéreo/)).toBeInTheDocument()
  await userEvent.click(consulta.getByRole('link'))
  expect(await screen.findByText('El hilo')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/ordenes/consultas/consulta-1')
})

it('filtra por estado con lo que el servidor sabe filtrar, y «todas» no manda filtro', async () => {
  const llamadas = stubApi(base)
  renderWithProviders(<ConsultasPage />, { perfil })
  await screen.findByRole('listitem', { name: 'Estéreo' })
  await userEvent.click(screen.getByRole('tab', { name: 'Respondidas' }))
  expect(await screen.findByText(/respondida en 26 min/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('tab', { name: 'Todas' }))
  await screen.findByRole('tab', { name: 'Todas', selected: true })
  expect(llamadas.map(({ query }) => `${query}`)).toEqual([
    'estado=abierta&page=1',
    'estado=respondida&page=1',
    'page=1',
  ])
})

it('dice cuando no hay consultas, cuando falla y cuando el servidor no lo permite', async () => {
  stubApi({ 'GET /ordenes/consultas': pagina([]) })
  const vacio = renderWithProviders(<ConsultasPage />, { perfil })
  expect(await screen.findByText('No hay consultas acá')).toBeInTheDocument()
  vacio.unmount()

  stubApi({ 'GET /ordenes/consultas': () => jsonResponse(500, { message: 'Se cayó.' }) })
  const roto = renderWithProviders(<ConsultasPage />, { perfil })
  expect(await screen.findByText('Se cayó.')).toBeInTheDocument()
  roto.unmount()

  stubApi({ 'GET /ordenes/consultas': () => jsonResponse(403, { message: 'No.' }) })
  renderWithProviders(<ConsultasPage />, { perfil })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
