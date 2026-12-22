import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { PiezaDelCatalogo } from '../api/catalogoApi'
import { administracion, soloLectura } from '../tramitesDePrueba'
import { CatalogoPage } from './CatalogoPage'
import { filtrarPiezas } from './filtrarPiezas'

const puerta: PiezaDelCatalogo = {
  uuid: 'pie-1',
  codigo: '001',
  descripcion: 'Puerta inventada',
  clase: 'Autoparte',
  requiere_ingeniero: false,
  condicion_entrega: 'Usada',
  pedida: true,
  desde: '2026-01-01',
  cambio_programado: null,
}
const optica: PiezaDelCatalogo = {
  ...puerta,
  uuid: 'pie-2',
  codigo: '002',
  descripcion: 'Óptica inventada',
  pedida: false,
  desde: null,
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('CatalogoPage', () => {
  it('empieza a pedir lo marcado desde la fecha elegida', async () => {
    const llamadas = stubApi({
      'GET /tramites/catalogo': ok({ pedidas: 1, piezas: [puerta, optica] }),
      'PUT /tramites/catalogo/pedidas': ok(
        { pedidas: 2, piezas: [puerta, { ...optica, pedida: true }] },
        'Se guardó el catálogo.',
      ),
    })
    renderWithProviders(<CatalogoPage />, { perfil: administracion })
    expect(await screen.findByText(/1 piezas se piden hoy, de las 2/)).toBeVisible()
    const empezar = screen.getByRole('button', { name: 'Empezar a pedirlas' })
    expect(empezar).toBeDisabled()

    await userEvent.type(screen.getByLabelText('Buscar por pieza o código'), 'optica')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Óptica inventada' }))
    await userEvent.type(screen.getByLabelText(/Desde qué día/), '2027-01-01')
    await userEvent.click(empezar)

    expect(await screen.findByText('Se guardó el catálogo.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      piezas: ['pie-2'],
      pedida: true,
      desde: '2027-01-01',
    })
  })

  it('al perfil de solo lectura le muestra el catálogo sin dejarle cambiarlo', async () => {
    stubApi({ 'GET /tramites/catalogo': ok({ pedidas: 1, piezas: [puerta, optica] }) })
    renderWithProviders(<CatalogoPage />, { perfil: soloLectura })
    expect(await screen.findByText(/1 piezas se piden hoy, de las 2/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Empezar a pedirlas' })).toBeNull()
    expect(screen.getByRole('checkbox', { name: 'Óptica inventada' })).toBeDisabled()
  })
})

describe('filtrarPiezas', () => {
  it('busca sin tildes por nombre o código y separa las que se piden', () => {
    const piezas = [puerta, optica]
    expect(filtrarPiezas(piezas, 'OPTICA', '')).toEqual([optica])
    expect(filtrarPiezas(piezas, '001', '')).toEqual([puerta])
    expect(filtrarPiezas(piezas, '', 'pedidas')).toEqual([puerta])
    expect(filtrarPiezas(piezas, '', 'programadas')).toEqual([])
  })
})
