import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { ArmarListaPage } from '../lista/ArmarListaPage'
import { administracion, planilla, pregunta, tramite } from '../tramitesDePrueba'
import { PlanillaPage } from './PlanillaPage'

const abrir = () =>
  renderWithProviders(<PlanillaPage />, {
    perfil: administracion,
    path: '/tramites/:uuid/planilla',
    entry: '/tramites/tra-1/planilla',
  })
const api = {
  'GET /tramites/tra-1/planillas': ok([planilla]),
  'GET /tramites/planillas/pla-1': ok(planilla),
  'GET /tramites/tra-1/piezas-posibles': ok([]),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('PlanillaPage', () => {
  it('muestra la revisión y recién carga cuando se confirma lo que pregunta el servidor', async () => {
    const llamadas = stubApi({
      ...api,
      'POST /tramites/planillas/pla-1/cargar': ({ body }: LlamadaApi) =>
        JSON.stringify(body) === '{"confirmar":true}'
          ? jsonResponse(200, {
              data: { ...planilla, estado: 'con_errores' },
              message: 'Se cargó 1 oblea.',
            })
          : jsonResponse(409, pregunta('Queda 1 renglón sin resolver.')),
    })
    abrir()
    expect(await screen.findByText(/Declaradas que no vinieron.*Capot inventado/)).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Imprimir la planilla de individualización' }),
    ).toHaveAttribute('href', expect.stringContaining('/archivos/arc-1'))

    await userEvent.click(screen.getByRole('button', { name: 'Confirmar y asignar 1 obleas' }))
    const ventana = await screen.findByRole('dialog', { name: 'Antes de seguir' })
    expect(within(ventana).getByText('Queda 1 renglón sin resolver.')).toBeVisible()
    await userEvent.click(within(ventana).getByRole('button', { name: 'Sí, seguir' }))

    expect(await screen.findByText('Se cargó 1 oblea.')).toBeVisible()
    expect(llamadas.filter(({ clave }) => clave.endsWith('/cargar'))).toHaveLength(2)
  })

  it('una persona elige la pieza de un renglón y pide que se recuerde', async () => {
    const llamadas = stubApi({
      ...api,
      'PUT /tramites/planillas/pla-1/renglones': ok(planilla, 'Se guardó la pieza.'),
    })
    abrir()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Elegir la pieza del renglón 2' }),
    )
    await userEvent.selectOptions(
      screen.getByLabelText('Pieza del catálogo'),
      '002 · Faro inventado',
    )
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'Recordarlo para las próximas planillas' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Se guardó la pieza.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      filas: [{ fila: 2, pieza_uuid: 'pie-2', recordar: true }],
    })
  })

  it('antes del envío al ente no se puede cargar, y dice por qué', async () => {
    stubApi({
      ...api,
      'GET /tramites/planillas/pla-1': ok({ ...planilla, se_puede_cargar: false }),
    })
    abrir()
    expect(await screen.findByText(/Primero registrá el envío al ente/)).toBeVisible()
    expect(screen.getByRole('button', { name: 'Confirmar y asignar 1 obleas' })).toBeDisabled()
  })
})

describe('ArmarListaPage', () => {
  it('pide el número grabado solo a las que lo llevan', async () => {
    const armando = {
      ...tramite,
      estado: 'armando',
      lista: { ...tramite.lista, congelada_at: null, piezas: [] },
    }
    const llamadas = stubApi({
      'GET /tramites/tra-1': ok(armando),
      'GET /tramites/tra-1/piezas-posibles': ok([
        {
          pieza_uuid: 'pie-9',
          codigo: '009',
          descripcion: 'Motor inventado',
          requiere_ingeniero: true,
          exige_numero_grabado: true,
        },
        {
          pieza_uuid: 'pie-1',
          codigo: '001',
          descripcion: 'Puerta inventada',
          requiere_ingeniero: false,
          exige_numero_grabado: false,
        },
      ]),
      'PUT /tramites/tra-1/piezas': ok(armando),
    })
    renderWithProviders(<ArmarListaPage />, {
      perfil: administracion,
      path: '/tramites/:uuid/piezas',
      entry: '/tramites/tra-1/piezas',
      otherRoutes: { '/tramites/:uuid': <p>El trámite</p> },
    })
    await userEvent.click(await screen.findByRole('checkbox', { name: '001 · Puerta inventada' }))
    expect(screen.queryByLabelText(/Número grabado/)).toBeNull()
    await userEvent.click(screen.getByRole('checkbox', { name: '009 · Motor inventado' }))
    await userEvent.type(screen.getByLabelText(/Número grabado · Motor inventado/), 'PRUEBA1')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar la lista (2)' }))

    expect(await screen.findByText('El trámite')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      piezas: [
        { pieza_uuid: 'pie-1', numero_grabado: null },
        { pieza_uuid: 'pie-9', numero_grabado: 'PRUEBA1' },
      ],
    })
  })
})
