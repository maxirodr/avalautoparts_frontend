import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { vehiculoDePrueba } from '../recepcion/recepcionDePrueba'
import { OcupacionPage } from './OcupacionPage'
import { ocupacionDePrueba, recepcionDelDiaDePrueba } from './ocupacionDePrueba'
import { RecepcionesPage } from './RecepcionesPage'

const sinIdentificar = {
  ...recepcionDelDiaDePrueba,
  falta_identificar: true,
  vehiculo: { uuid: 'caso-2', rp: null, dominio: 'ZZ777ZZ', marca: null, modelo: null },
}
const montar = () => renderWithProviders(<OcupacionPage />, { perfil: perfilDePrueba })

it('muestra todos los predios juntos y cada sector en números', async () => {
  stubApi({
    'GET /predio/ocupacion': ok(ocupacionDePrueba),
    'GET /predio/recepciones': pagina([sinIdentificar]),
  })
  montar()

  expect(await screen.findByText('25 %')).toBeInTheDocument()
  const predio = within(screen.getByRole('region', { name: 'Parque Industrial' }))
  expect(predio.getByRole('button', { name: /^D-1 ?4 ?Completo$/ })).toBeInTheDocument()
  expect(predio.getByRole('button', { name: /^D-2 ?0 ?Vacío · entran 16$/ })).toBeInTheDocument()
  expect(predio.getByRole('button', { name: /^Descarga ?1 ?Sin tope$/ })).toBeInTheDocument()
  expect(await screen.findByText('ZZ777ZZ')).toBeInTheDocument()
})

it('al abrir un sector dice qué vehículos hay parados ahí', async () => {
  stubApi({
    'GET /predio/ocupacion': ok(ocupacionDePrueba),
    'GET /predio/recepciones': pagina([]),
    'GET /predio/sectores/sector-1/vehiculos': ok([
      {
        uuid: 'caso-1',
        rp: 99001,
        dominio: 'ZZ999ZZ',
        marca: 'Volkswagen',
        modelo: null,
        anio: null,
        parte: null,
      },
      {
        uuid: 'caso-2',
        rp: 99002,
        dominio: null,
        marca: 'Marca Inventada',
        modelo: null,
        anio: 2015,
        parte: 'cabina',
      },
    ]),
  })
  montar()
  await userEvent.click(await screen.findByRole('button', { name: /^D-1/ }))
  const dialogo = within(screen.getByRole('dialog', { name: 'Parque Industrial · D-1' }))
  expect(await dialogo.findByText('RP 99001')).toBeInTheDocument()
  expect(dialogo.getByText('ZZ999ZZ · Volkswagen')).toBeInTheDocument()
  // Del vehículo partido, cada parte ocupa su lugar: se dice cuál es.
  const partes = dialogo.getAllByRole('listitem')
  expect(partes).toHaveLength(2)
  expect(partes[1]).toHaveTextContent('RP 99002')
  expect(partes[1]).toHaveTextContent('Cabina')
  expect(partes[0]).not.toHaveTextContent(/Chasis|Cabina/)
})

it('dice dónde está un vehículo sin ir a buscarlo', async () => {
  stubApi({
    'GET /predio/ocupacion': ok({ ...ocupacionDePrueba, predios: [] }),
    'GET /predio/recepciones': pagina([]),
    'GET /predio/vehiculos': ok([{ ...vehiculoDePrueba, ubicacion: 'La Loma · C-3' }]),
  })
  montar()
  await userEvent.type(screen.getByLabelText('¿Dónde está?'), '99001{Enter}')
  expect(await screen.findByText(/La Loma · C-3/)).toBeInTheDocument()
  expect(screen.getByText('Todavía no hay sectores cargados')).toBeInTheDocument()
})

it('la lista del día cuenta qué entró, y al cambiar de día vuelve a pedirla', async () => {
  const llamadas = stubApi({ 'GET /predio/recepciones': pagina([recepcionDelDiaDePrueba]) })
  renderWithProviders(<RecepcionesPage />, { perfil: perfilDePrueba, entry: '/?dia=2026-12-01' })
  const tabla = within(await screen.findByRole('table', { name: 'Recepciones' }))
  expect(tabla.getByText('Bajó de la batea')).toBeInTheDocument()
  expect(tabla.getByText('2 diferencias')).toBeInTheDocument()
  expect(llamadas.find(({ query }) => query.has('dia'))?.query.get('dia')).toBe('2026-12-01')
})

it('sin permiso no muestra nada de la lista', async () => {
  stubApi({ 'GET /predio/recepciones': () => jsonResponse(403, { message: 'No autorizado' }) })
  renderWithProviders(<RecepcionesPage />, { perfil: perfilDePrueba })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Por identificar' })).not.toBeInTheDocument()
})
