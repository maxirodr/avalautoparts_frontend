import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { companiaDePrueba } from '../casosDePrueba'
import { FacturasTab } from './FacturasTab'
import { factura, ordenDePago, otraFactura } from './pagosDePrueba'
import { PagosPage } from './PagosPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

function abrir(permisos: Permission[]) {
  renderWithProviders(<PagosPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/pagos',
    entry: '/pagos',
    children: <FacturasTab />,
  })
}
const respuestas = {
  'GET /casos/facturas': pagina([factura, otraFactura]),
  'GET /casos/companias': pagina([companiaDePrueba]),
}

describe('Facturas y órdenes de pago', () => {
  it('paga dos facturas con una orden: propone lo que falta de cada una', async () => {
    const llamadas = stubApi({
      ...respuestas,
      'POST /casos/ordenes-pago': ok(ordenDePago, 'Orden de pago 5 confirmada.'),
    })
    abrir(['casos.ver_costos', 'casos.pagos'])
    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'Pagar Factura A 0001-00000001' }),
    )
    await userEvent.click(screen.getByRole('checkbox', { name: 'Pagar Factura A 0001-00000002' }))
    await userEvent.click(screen.getByRole('button', { name: /^Armar la orden.*1\.200\.000,50/ }))
    const ventana = within(screen.getByRole('dialog'))
    expect(ventana.getByLabelText('Se paga de Factura A 0001-00000002')).toHaveValue('200.000,50')
    await userEvent.type(ventana.getByLabelText('Fecha del pago'), '2026-12-18')
    await userEvent.click(ventana.getByRole('button', { name: 'Confirmar el pago' }))
    expect(await ventana.findByText('Indicá el medio de pago.')).toBeVisible()
    await userEvent.type(ventana.getByLabelText('Medio de pago'), 'Transferencia')
    await userEvent.click(ventana.getByRole('button', { name: 'Confirmar el pago' }))

    expect(await screen.findByText('Orden de pago 5 confirmada.')).toBeVisible()
    expect(llamadas.filter(({ clave }) => clave === 'POST /casos/ordenes-pago')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /^Armar la orden/ })).toBeNull()
  })

  it('si las facturas son de distintos proveedores, lo dice el servidor en la ventana', async () => {
    stubApi({
      ...respuestas,
      'POST /casos/ordenes-pago': () =>
        jsonResponse(422, {
          message: 'Todas las facturas de la orden tienen que ser del mismo proveedor.',
          errors: { regla: 'proveedores_distintos' },
        }),
    })
    abrir(['casos.ver_costos', 'casos.pagos'])
    await userEvent.click(
      await screen.findByRole('checkbox', { name: 'Pagar Factura A 0001-00000001' }),
    )
    await userEvent.click(screen.getByRole('button', { name: /^Armar la orden/ }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.type(ventana.getByLabelText('Fecha del pago'), '2026-12-18')
    await userEvent.type(ventana.getByLabelText('Medio de pago'), 'Cheque')
    await userEvent.click(ventana.getByRole('button', { name: 'Confirmar el pago' }))
    expect(await ventana.findByText(/tienen que ser del mismo proveedor/)).toBeVisible()
  })

  it('quien solo ve los costos mira las facturas sin poder pagarlas', async () => {
    stubApi(respuestas)
    abrir(['casos.ver_costos'])
    expect(await screen.findByText('Factura A 0001-00000001')).toBeVisible()
    expect(screen.queryByRole('checkbox', { name: /^Pagar/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Cargar una factura' })).toBeNull()
  })
})
