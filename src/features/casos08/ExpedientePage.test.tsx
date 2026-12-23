import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import type { Expediente } from './api/casos08Api'
import { ExpedientePage } from './ExpedientePage'
import { exencionDePrueba, expedienteDePrueba, tramiteDePrueba } from './expedienteDePrueba'

afterEach(() => {
  vi.unstubAllGlobals()
})

const papel = () => new File(['%PDF-1.4'], 'papel.pdf', { type: 'application/pdf' })

function abrir(
  permisos: Permission[],
  cambios: Partial<Expediente> = {},
  respuestas: Parameters<typeof stubApi>[0] = {},
) {
  const llamadas = stubApi({
    'GET /casos08/caso-1': ok({ ...expedienteDePrueba, ...cambios }),
    'GET /casos/opciones': () => jsonResponse(403, { message: 'Sin permiso.' }),
    ...respuestas,
  })
  renderWithProviders(<ExpedientePage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/circuito-del-08/:uuid',
    entry: '/circuito-del-08/caso-1',
  })
  return llamadas
}

describe('ExpedientePage', () => {
  it('registra la venta solo con su comprobante', async () => {
    const vendido = {
      ...expedienteDePrueba,
      venta: { comprador: 'Cliente De Prueba', fecha: '2026-12-18', comprobante: '/papel' },
    }
    const llamadas = abrir(
      ['casos08.gestionar'],
      {},
      { 'POST /casos08/caso-1/venta': ok(vendido, 'La venta quedó registrada.') },
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar la venta' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.type(ventana.getByLabelText('Nombre completo del cliente'), 'Cliente De Prueba')
    await userEvent.type(ventana.getByLabelText('Fecha de la venta'), '2026-12-18')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
    expect(await ventana.findByText('Adjuntá el comprobante.')).toBeVisible()
    expect(llamadas.some(({ clave }) => clave.startsWith('POST'))).toBe(false)

    await userEvent.upload(ventana.getByLabelText('Comprobante (PDF o foto)'), papel())
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('La venta quedó registrada.')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Registrar la venta' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Registrar la denuncia de venta' })).toBeVisible()
  })

  it('dice cuándo la espera y el aviso de la exención están sin definir', async () => {
    abrir(['casos08.gestionar'], { exencion: exencionDePrueba })
    expect(await screen.findByText('Sin definir: no hay plazo cargado')).toBeVisible()
    expect(screen.getByText('Sin definir: no avisa')).toBeVisible()
  })

  it('propone el trámite impositivo y deja corregirlo', async () => {
    abrir(['casos08.gestionar'], { tramites: [tramiteDePrueba] })
    await userEvent.click(
      await screen.findByRole('button', { name: 'Registrar: Cambio, al ingresar' }),
    )
    const ventana = within(screen.getByRole('dialog'))
    expect(ventana.getByLabelText('Qué trámite se hizo')).toHaveValue('cambio')
    expect(ventana.getByLabelText('En qué ente')).toHaveValue('Ente de prueba')
  })

  it('pide el número de trámite al presentar la exención y el expediente si la derivan', async () => {
    abrir(['casos08.gestionar'], { exencion: exencionDePrueba })
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar un paso' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.selectOptions(ventana.getByLabelText('Qué pasó'), 'Se presentó')
    expect(ventana.getByLabelText('Número de trámite')).toBeVisible()
    await userEvent.selectOptions(
      ventana.getByLabelText('Qué pasó'),
      'La derivaron a un expediente',
    )
    expect(ventana.queryByLabelText('Número de trámite')).toBeNull()
    expect(ventana.getByLabelText('Número de expediente')).toBeVisible()
  })

  it('quien decide el desarme no carga nada más', async () => {
    abrir(['casos08.decidir_desarme'])
    expect(await screen.findByRole('button', { name: 'Vuelve a la baja' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Registrar la venta' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cargar los datos' })).toBeNull()
  })

  it('dice cuándo volvió a la baja, quién lo decidió y por qué', async () => {
    const vuelve = {
      cuando: '2026-12-22T10:00:00-03:00',
      motivo: 'La deuda supera el valor',
      quien: 'Supervisión Ficticia',
    }
    abrir(['casos08.consultar'], { vuelve_a_la_baja: vuelve })
    expect(
      await screen.findByText(/Lo decidió Supervisión Ficticia\. La deuda supera el valor/),
    ).toBeVisible()
  })
})
