import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { fichaDelCaso, opcionesDeCasos } from '../casosDePrueba'
import type { FichaDelCaso } from '../api/fichaApi'
import { AvisosTab } from './AvisosTab'
import { FichaDelCasoLayout } from './FichaDelCasoLayout'
import { FichaTab } from './FichaTab'

afterEach(() => {
  vi.unstubAllGlobals()
})

const conFicha = (cambios: Partial<FichaDelCaso> = {}) => ({
  'GET /casos/caso-1': ok({ ...fichaDelCaso, ...cambios }),
  'GET /casos/opciones': ok(opcionesDeCasos),
})
function abrir(permisos: Permission[], tab = <FichaTab />) {
  renderWithProviders(<FichaDelCasoLayout />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/casos/:uuid',
    entry: '/casos/caso-1',
    children: tab,
  })
}
const pendiente = { pedido: 'aut-1', motivo: 'La compañía dio de baja la compra', anulado_at: null }

describe('Lo que se sale del recorrido normal', () => {
  it('pide la anulación con su motivo y la ficha muestra que espera autorización', async () => {
    const llamadas = stubApi({
      ...conFicha(),
      'POST /casos/caso-1/anulacion': ok(
        { ...fichaDelCaso, anulacion: pendiente },
        'La anulación quedó pedida. Falta que la autoricen.',
      ),
    })
    abrir(['casos.ver', 'casos.anular'])
    await userEvent.click(await screen.findByRole('button', { name: 'Pedir la anulación' }))
    const ventana = screen.getByRole('dialog')
    const mandar = within(ventana).getByRole('button', { name: 'Pedir la anulación' })
    await userEvent.click(mandar)
    expect(await within(ventana).findByText('Escribí el motivo.')).toBeVisible()
    await userEvent.type(within(ventana).getByLabelText('Motivo'), pendiente.motivo)
    await userEvent.click(mandar)

    expect(await screen.findByText(/Falta que la autoricen/)).toBeVisible()
    const situacion = screen.getByRole('region', { name: 'Anulación' })
    expect(situacion).toHaveTextContent('está pedida y espera autorización')
    expect(within(situacion).getByRole('link', { name: 'Ver el pedido' })).toHaveAttribute(
      'href',
      '/autorizaciones/aut-1',
    )
    expect(screen.queryByRole('button', { name: 'Pedir la anulación' })).toBeNull()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      motivo: pendiente.motivo,
    })
  })

  it('el complicado se ve con su motivo y solo lo levanta quien puede', async () => {
    const complicado = { complicado: true, complicado_motivo: 'Falta un papel' }
    const llamadas = stubApi({
      ...conFicha(complicado),
      'DELETE /casos/caso-1/complicado': ok(fichaDelCaso, 'Se levantó la marca.'),
    })
    abrir(['casos.marcar_complicado', 'casos.levantar_complicado'])
    expect(await screen.findByRole('region', { name: 'Caso complicado' })).toHaveTextContent(
      'no se puede desarmar. Falta un papel',
    )
    expect(screen.queryByRole('button', { name: 'Marcar como caso complicado' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Levantar la marca' }))
    const ventana = screen.getByRole('dialog')
    await userEvent.click(within(ventana).getByRole('button', { name: 'Levantar la marca' }))
    expect(await screen.findByText('Se levantó la marca.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('DELETE'))?.body).toEqual({ motivo: null })
  })

  it('registra un movimiento a mano: solo los que se cargan a mano, en hora de Argentina', async () => {
    const llamadas = stubApi({
      ...conFicha(),
      'POST /casos/caso-1/movimientos': () =>
        jsonResponse(422, {
          message: 'Revisá los datos.',
          errors: { fecha: ['La fecha del movimiento no puede ser futura.'] },
        }),
    })
    abrir(['casos.ver', 'casos.editar'])
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar un movimiento' }))
    const ventana = screen.getByRole('dialog')
    const tipo = within(ventana).getByLabelText('Qué pasó')
    expect(await within(tipo).findByRole('option', { name: 'Retirado' })).toBeInTheDocument()
    expect(within(tipo).queryByRole('option', { name: 'Llegó al predio' })).toBeNull()
    await userEvent.selectOptions(tipo, 'retiro')
    await userEvent.type(within(ventana).getByLabelText('Cuándo'), '2026-12-30T09:15')
    await userEvent.click(within(ventana).getByRole('button', { name: 'Registrar' }))

    expect(
      await within(ventana).findByText('La fecha del movimiento no puede ser futura.'),
    ).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('POST'))?.body).toEqual({
      tipo: 'retiro',
      fecha: '2026-12-30T09:15:00-03:00',
      comentario: null,
    })
  })

  it('quien solo mira no tiene ninguna acción, y ve qué se le avisó al tramitador', async () => {
    stubApi({ ...conFicha(), 'GET /casos/caso-1/avisos': ok([]) })
    abrir(['casos.ver'], <AvisosTab />)
    expect(await screen.findByText('Todavía no se le avisó nada al tramitador')).toBeVisible()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
