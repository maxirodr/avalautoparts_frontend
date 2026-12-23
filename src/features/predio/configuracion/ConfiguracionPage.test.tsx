import { screen, within } from '@testing-library/react'
import type { Permission } from '@/app/permissions/permission'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { ConfiguracionPage } from './ConfiguracionPage'

const ubicacion = {
  uuid: 'predio-1',
  nombre: 'Parque Industrial',
  tipo: 'propia',
  direccion: null,
  activo: true,
  funciones: ['guarda_autos'],
}
const sector = { uuid: 's-1', numero: 1, nombre: null, es_provisorio: false, tope: 4, activo: true }
const descarga = { ...sector, uuid: 's-0', numero: null, nombre: 'Descarga', es_provisorio: true }
const zona = {
  uuid: 'zona-d',
  letra: 'D',
  nombre: null,
  tope: 20,
  activo: true,
  sectores: [sector, { ...descarga, tope: null }],
}

function abrir(
  extra: Parameters<typeof stubApi>[0] = {},
  permisos: Permission[] = ['predio.configurar'],
) {
  const llamadas = stubApi({
    'GET /predio/ubicaciones': ok([ubicacion]),
    'GET /predio/ubicaciones/predio-1/zonas': ok([zona]),
    ...extra,
  })
  renderWithProviders(<ConfiguracionPage />, {
    perfil: { ...perfilDePrueba, permisos },
  })
  return llamadas
}

it('quien solo mira ve las zonas y sus topes, sin ningún botón que los cambie', async () => {
  abrir({}, ['predio.consultar'])
  const region = within(await screen.findByRole('region', { name: 'Zona D' }))
  expect(region.getByText('Tope: 20')).toBeInTheDocument()
  expect(region.getByText('D-1')).toBeInTheDocument()
  expect(screen.queryAllByRole('button')).toEqual([])
})

it('muestra cada zona con sus sectores y sus topes', async () => {
  abrir()
  const region = within(await screen.findByRole('region', { name: 'Zona D' }))
  expect(region.getByText('Tope: 20')).toBeInTheDocument()
  expect(region.getByRole('button', { name: /^D-1 ?Tope: 4$/ })).toBeInTheDocument()
  expect(region.getByRole('button', { name: /^Descarga ?Sin tope$/ })).toBeInTheDocument()
})

it('cambiar el tope de un sector manda sus datos enteros', async () => {
  const llamadas = abrir({ 'PUT /predio/sectores/s-1': ok({}) })
  await userEvent.click(await screen.findByRole('button', { name: /^D-1/ }))
  const tope = screen.getByLabelText('Tope de vehículos')
  await userEvent.clear(tope)
  await userEvent.type(tope, '6')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  await vi.waitFor(() => {
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      es_provisorio: false,
      numero: 1,
      nombre: null,
      tope: 6,
      activo: true,
    })
  })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('un tope que no es un número no se manda, y una zona cargada no se queda sin tope', async () => {
  const llamadas = abrir()
  await userEvent.click(await screen.findByRole('button', { name: 'Editar la zona D' }))
  const tope = screen.getByLabelText('Tope de vehículos')
  await userEvent.clear(tope)
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText('Indicá el tope de vehículos de la zona.')).toBeInTheDocument()
  await userEvent.type(tope, 'diez')
  expect(await screen.findByText('Escribí un número entero.')).toBeInTheDocument()
  expect(llamadas.some(({ clave }) => clave.startsWith('PUT'))).toBe(false)
})

it('lo que el servidor rechaza se ve al lado del dato', async () => {
  abrir({
    'POST /predio/ubicaciones/predio-1/zonas': () =>
      jsonResponse(422, {
        message: 'Revisá los datos.',
        errors: { letra: ['Ese predio ya tiene una zona con esa letra.'] },
      }),
  })
  await userEvent.click(await screen.findByRole('button', { name: 'Agregar zona' }))
  await userEvent.type(screen.getByLabelText('Letra'), 'd')
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  expect(await screen.findByText(/ya tiene una zona con esa letra/)).toBeInTheDocument()
})

it('sin permiso no muestra nada', async () => {
  stubApi({ 'GET /predio/ubicaciones': () => jsonResponse(403, { message: 'No autorizado' }) })
  renderWithProviders(<ConfiguracionPage />, { perfil: perfilDePrueba })
  expect(await screen.findByText('No tenés permiso para ver esto')).toBeInTheDocument()
})
