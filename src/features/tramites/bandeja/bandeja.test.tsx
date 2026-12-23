import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { administracion, fila, supervision, totales, tramite } from '../tramitesDePrueba'
import { BandejaDeTramitesPage } from './BandejaDeTramitesPage'
import { PedirUrgentePage } from './PedirUrgentePage'
import { PorDefinirPage } from './PorDefinirPage'
import { ReiterativosPage } from './ReiterativosPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('BandejaDeTramitesPage', () => {
  const api = {
    'GET /tramites/bandeja': pagina([fila]),
    'GET /tramites/bandeja/totales': ok(totales),
  }

  it('arranca en lo que hay que enviar y cambia de cola con sus totales', async () => {
    const llamadas = stubApi(api)
    renderWithProviders(<BandejaDeTramitesPage />, { perfil: administracion })

    expect(await screen.findByRole('link', { name: 'RP 100' })).toHaveAttribute(
      'href',
      '/tramites/tra-1',
    )
    expect(screen.getByText('Urgente')).toBeVisible()
    expect(screen.getByText(/falta la documentación en Bahía Blanca/)).toBeVisible()
    expect(await screen.findByRole('link', { name: 'Reiterativos (2)' })).toBeVisible()

    await userEvent.click(screen.getByRole('button', { name: /^Por vencer/ }))
    await vi.waitFor(() => {
      const colas = llamadas
        .filter(({ clave }) => clave === 'GET /tramites/bandeja')
        .map(({ query }) => query.get('cola'))
      expect(colas).toEqual(['por_enviar', 'por_vencer'])
    })
  })

  it('el listado del día muestra qué pasó con cada renglón', async () => {
    stubApi({
      ...api,
      'POST /tramites/fechas-fin': ok(
        {
          cargadas: 1,
          renglones: [
            {
              fila: 2,
              dominio: 'ZZ999ZZ',
              fecha: '2026-10-05',
              resultado: 'cargada',
              fecha_cargada: '2026-10-05',
            },
            {
              fila: 3,
              dominio: 'ZZ998ZZ',
              fecha: '2026-10-05',
              resultado: 'sin_tramite',
              fecha_cargada: null,
            },
          ],
        },
        'Se cargó 1 fecha.',
      ),
    })
    renderWithProviders(<BandejaDeTramitesPage />, { perfil: administracion })
    await userEvent.click(screen.getByRole('button', { name: 'Subir el listado del día' }))
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    expect(await screen.findByText('Elegí el archivo.')).toBeVisible()

    await userEvent.upload(screen.getByLabelText('Archivo'), new File(['x'], 'dia.csv'), {
      applyAccept: false,
    })
    await userEvent.click(screen.getByRole('button', { name: 'Subir' }))
    expect(await screen.findByText('Cargada, con su alarma')).toBeVisible()
    expect(screen.getByText('No hay un trámite de ese dominio')).toBeVisible()
  })

  it('quien solo mira no puede subir el listado', async () => {
    stubApi(api)
    renderWithProviders(<BandejaDeTramitesPage />, { perfil: supervision })
    expect(await screen.findByRole('link', { name: 'RP 100' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Subir el listado del día' })).toBeNull()
  })
})

describe('PorDefinirPage', () => {
  it('se elige con qué trámite se da de baja', async () => {
    const baja = { ...fila.vehiculo, desde: '2026-10-05T10:00:00Z' }
    const llamadas = stubApi({
      'GET /tramites/por-definir': ok([baja]),
      'POST /tramites/por-definir/caso-1': ok(tramite, 'El trámite quedó abierto.'),
    })
    renderWithProviders(<PorDefinirPage />, { perfil: administracion })
    await userEvent.click(
      await screen.findByRole('button', { name: 'Elegir el tipo de baja de RP 100' }),
    )
    await userEvent.selectOptions(
      screen.getByLabelText('Con qué trámite se da de baja'),
      'Baja digital · IPV',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El trámite quedó abierto.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      circuito: 'digital_ipv',
    })
  })
})

describe('ReiterativosPage', () => {
  it('distingue el que espera confirmación del que no salió', async () => {
    const reenvio = {
      uuid: 'ree-1',
      numero: 1,
      propuesto_at: '2026-10-05T10:00:00Z',
      enviado_at: null,
      medio: null,
      correo_registro: null,
      envio_estado: null,
      envio_error: null,
      tramite: fila,
    }
    stubApi({
      'GET /tramites/reenvios': pagina([
        reenvio,
        {
          ...reenvio,
          uuid: 'ree-2',
          medio: 'correo',
          correo_registro: 'registro@e2e.test',
          envio_estado: 'fallido',
          envio_error: 'La casilla no existe.',
        },
      ]),
    })
    renderWithProviders(<ReiterativosPage />, { perfil: administracion })
    expect(await screen.findByText('Espera que lo confirmes')).toBeVisible()
    expect(screen.getByText('No salió')).toBeVisible()
    expect(screen.getByText('La casilla no existe.')).toBeVisible()
  })
})

describe('PedirUrgentePage', () => {
  it('manda el RP y muestra el rechazo del servidor en su campo', async () => {
    let existe = false
    const llamadas = stubApi({
      'POST /tramites/pedidos-urgentes': () =>
        existe
          ? jsonResponse(201, { data: { uuid: 'ped-1' }, message: 'Le avisamos a administración.' })
          : jsonResponse(422, {
              message: 'No hay un trámite de ese RP.',
              errors: { rp: ['No hay un trámite de ese RP.'] },
            }),
    })
    renderWithProviders(<PedirUrgentePage />, { perfil: perfilDePrueba })
    const enviar = screen.getByRole('button', { name: 'Pedir urgente' })
    await userEvent.click(enviar)
    expect(await screen.findByText('Escribí el RP, solo con números.')).toBeVisible()

    await userEvent.type(screen.getByLabelText('RP del vehículo'), '100')
    await userEvent.click(enviar)
    expect(await screen.findByText('No hay un trámite de ese RP.')).toBeVisible()

    existe = true
    await userEvent.click(enviar)
    expect(await screen.findByText('Le avisamos a administración.')).toBeVisible()
    expect(llamadas.at(-1)?.body).toEqual({ rp: 100, motivo: '' })
  })
})
