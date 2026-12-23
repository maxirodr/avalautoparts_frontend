import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Tramite } from '../api/tramitesApi'
import { jsonResponse, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi, type LlamadaApi } from '@/test/stubApi'
import { administracion, pregunta, supervision, tramite } from '../tramitesDePrueba'
import { pasosPosibles } from './pasosPosibles'
import { TramitePage } from './TramitePage'

const abrir = (perfil = administracion) =>
  renderWithProviders(<TramitePage />, {
    perfil,
    path: '/tramites/:uuid',
    entry: '/tramites/tra-1',
  })
const api = {
  'GET /tramites/tra-1': ok(tramite),
  'GET /tramites/tra-1/planillas': ok([]),
}
const confirma = ({ body }: LlamadaApi) =>
  typeof body === 'object' && body !== null && Reflect.get(body, 'confirmar') === true

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('TramitePage', () => {
  it('el reiterativo sale recién cuando la persona confirma lo que pregunta el servidor', async () => {
    const llamadas = stubApi({
      ...api,
      'POST /tramites/tra-1/reenviar': (llamada) =>
        confirma(llamada)
          ? jsonResponse(200, { data: tramite, message: 'La planilla sale para el registro.' })
          : jsonResponse(409, pregunta('¿La consulta del ente todavía no lo muestra aprobado?')),
    })
    abrir()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Volver a mandar la planilla' }),
    )
    const ventana = await screen.findByRole('dialog', { name: 'Antes de seguir' })
    expect(within(ventana).getByText(/todavía no lo muestra aprobado/)).toBeVisible()

    await userEvent.click(within(ventana).getByRole('button', { name: 'Sí, seguir' }))
    expect(await screen.findByText('La planilla sale para el registro.')).toBeVisible()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      llamadas.filter(({ clave }) => clave === 'POST /tramites/tra-1/reenviar').map(confirma),
    ).toEqual([false, true])
  })

  it('muestra lo que contesta el servidor cuando falta algo para reenviar', async () => {
    const mensaje = 'Falta cargar el correo del registro.'
    stubApi({
      ...api,
      'POST /tramites/tra-1/reenviar': () =>
        jsonResponse(422, { message: mensaje, errors: { regla: ['falta_correo'] } }),
    })
    abrir()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Volver a mandar la planilla' }),
    )
    expect(await screen.findByText(mensaje)).toBeVisible()
  })

  it('registra la aprobación con la fecha elegida', async () => {
    const llamadas = stubApi({
      ...api,
      'POST /tramites/tra-1/finalizar': ok(
        { ...tramite, estado: 'finalizado' },
        'El trámite quedó finalizado.',
      ),
    })
    abrir()
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar la aprobación' }))
    await userEvent.type(screen.getByLabelText(/Qué día lo aprobaron/), '2026-10-06')
    await userEvent.click(screen.getByRole('button', { name: 'Finalizar el trámite' }))

    expect(await screen.findByText('El trámite quedó finalizado.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.endsWith('/finalizar'))?.body).toEqual({
      aprobado_el: '2026-10-06',
    })
  })

  it('quien solo mira ve el trámite sin ningún botón para cambiarlo', async () => {
    stubApi(api)
    abrir(supervision)
    expect(await screen.findByRole('heading', { name: 'Baja · RP 100' })).toBeVisible()
    expect(screen.queryAllByRole('button')).toEqual([])
  })

  it('en el circuito digital no hay reiterativo', async () => {
    stubApi({ ...api, 'GET /tramites/tra-1': ok({ ...tramite, circuito: 'digital_ipv' }) })
    abrir()
    expect(await screen.findByRole('heading', { name: 'Baja · RP 100' })).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Reiterativo' })).toBeNull()
  })
})

describe('pasosPosibles', () => {
  const pasos = (cambios: Partial<Tramite>) =>
    pasosPosibles({ ...tramite, ...cambios }).map(({ que }) => que)

  it('ofrece solo los pasos del estado en que está', () => {
    expect(pasos({ estado: 'armando', documentacion_en_bahia_at: null })).toEqual([
      'documentacion-en-bahia',
      'congelar-lista',
      'enviar',
    ])
    expect(pasos({ estado: 'lista_congelada' })).toEqual(['enviar'])
    expect(pasos({ estado: 'rechazado' })).toEqual(['rehacer'])
    expect(pasos({ estado: 'enviado' })).toEqual([])
    expect(pasos({ estado: 'finalizado' })).toEqual([])
  })
})
