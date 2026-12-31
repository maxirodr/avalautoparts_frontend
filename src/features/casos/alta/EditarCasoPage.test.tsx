import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { companiaDePrueba, fichaDelCaso, opcionesDeCasos } from '../casosDePrueba'
import { EditarCasoPage } from './CasoExistentePage'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('si el vehículo ya está partido, corregirle el tipo muestra el motivo del servidor y no sale de la pantalla', async () => {
  const motivo =
    'El vehículo ya está partido en chasis y cabina: no se le puede cambiar el tipo de vehículo.'
  const llamadas = stubApi({
    'GET /casos/caso-1': ok(fichaDelCaso),
    'GET /casos/opciones': ok(opcionesDeCasos),
    'GET /casos/marcas/1/modelos': ok([{ id: 10, nombre: 'Modelo Uno' }]),
    'GET /casos/companias': pagina([companiaDePrueba]),
    'GET /casos/companias/com-1': ok(companiaDePrueba),
    'GET /predio/ubicaciones': ok([]),
    'PUT /casos/caso-1': () =>
      jsonResponse(422, { message: motivo, errors: { regla: 'vehiculo_partido' } }),
  })
  renderWithProviders(<EditarCasoPage />, {
    perfil: { ...perfilDePrueba, permisos: ['casos.ver', 'casos.editar'] },
    path: '/casos/:uuid/editar',
    entry: '/casos/caso-1/editar',
    otherRoutes: { '/casos/:uuid': <p>La ficha</p> },
  })
  await userEvent.click(await screen.findByRole('button', { name: 'Guardar los cambios' }))
  expect(await screen.findByText(motivo)).toBeVisible()
  expect(screen.queryByText('La ficha')).toBeNull()
  expect(llamadas.some(({ clave }) => clave === 'PUT /casos/caso-1')).toBe(true)
})
