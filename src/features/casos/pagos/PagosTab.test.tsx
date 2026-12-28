import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { fichaDelCaso, opcionesDeCasos } from '../casosDePrueba'
import { FichaDelCasoLayout } from '../ficha/FichaDelCasoLayout'
import { factura, plata } from './pagosDePrueba'
import { PagosTab } from './PagosTab'

afterEach(() => {
  vi.unstubAllGlobals()
})

const conPlata = (cambios = {}) => ({
  'GET /casos/caso-1': ok({ ...fichaDelCaso, ...plata, ...cambios }),
  'GET /casos/opciones': ok(opcionesDeCasos),
})
function abrir(permisos: Permission[]) {
  renderWithProviders(<FichaDelCasoLayout />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/casos/:uuid',
    entry: '/casos/caso-1',
    children: <PagosTab />,
  })
}

describe('La plata del vehículo', () => {
  it('suma el costo y los gastos, y avisa que falta la factura', async () => {
    stubApi(conPlata())
    abrir(['casos.ver', 'casos.ver_costos'])
    expect(await screen.findByText('Falta la factura del proveedor.')).toBeVisible()
    expect(screen.getByText('Total invertido en este vehículo').nextSibling).toHaveTextContent(
      /1\.250\.000/,
    )
    expect(screen.queryByRole('button', { name: 'Cargar el costo' })).toBeNull()
  })

  it('en dólares manda solo los dólares, con la cotización cargada a mano', async () => {
    const llamadas = stubApi({
      ...conPlata({ facturas: [factura] }),
      'PUT /casos/caso-1/costo': ok({ uuid: 'caso-1' }, 'El costo quedó guardado.'),
    })
    abrir(['casos.ver', 'casos.ver_costos', 'casos.pagos'])
    await userEvent.click(await screen.findByRole('button', { name: 'Cargar el costo' }))
    const ventana = within(screen.getByRole('dialog'))
    await userEvent.selectOptions(ventana.getByLabelText('Se pagó en'), 'Dólares')
    const importe = ventana.getByLabelText(/^Costo en dólares/)
    await userEvent.clear(importe)
    await userEvent.type(importe, '1.500')
    await userEvent.click(ventana.getByLabelText('Cargar la cotización a mano'))
    await userEvent.type(ventana.getByLabelText('Dólar, compra'), '1400,50')
    await userEvent.type(ventana.getByLabelText(/^Dólar, venta/), '1450')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
    expect(await ventana.findByText('Cargá la fecha del pago para la cotización.')).toBeVisible()
    await userEvent.type(ventana.getByLabelText('Fecha del pago'), '2026-12-18')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El costo quedó guardado.')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      costo_usd: 150000,
      fecha_pago: '2026-12-18',
      estado_pago: 'adeuda',
      cotizacion_manual: { compra: '1400.50', venta: '1450' },
    })
  })

  it('un 04C sin costo no pide la factura aunque no tenga ninguna', async () => {
    stubApi(
      conPlata({
        tipo_caso: { valor: 'baja_04c', etiqueta: '04C' },
        documentos_faltantes: [],
        facturas: [],
      }),
    )
    abrir(['casos.ver', 'casos.ver_costos'])
    expect(await screen.findByText('Total invertido en este vehículo')).toBeVisible()
    expect(screen.queryByText('Falta la factura del proveedor.')).toBeNull()
  })

  it('con costo y sin factura avisa que falta, porque el servidor la pide', async () => {
    stubApi(
      conPlata({
        documentos_faltantes: [{ codigo: 'factura_proveedor', nombre: 'Factura del proveedor' }],
        facturas: [],
      }),
    )
    abrir(['casos.ver', 'casos.ver_costos'])
    expect(await screen.findByText('Falta la factura del proveedor.')).toBeVisible()
  })

  it.each([
    ['dia_habil_anterior', '1425,25 del 17/12/2026 (del último día hábil anterior)'],
    ['manual', '1425,25 del 17/12/2026 (cargada a mano)'],
    ['automatica', '1425,25 del 17/12/2026'],
  ])('marca de dónde salió la cotización (%s)', async (origen, texto) => {
    stubApi(
      conPlata({
        costo_usd: 100000,
        cotizacion: {
          fecha: '2026-12-17',
          compra: '1400.50',
          venta: '1450',
          promedio: '1425.25',
          origen,
        },
      }),
    )
    abrir(['casos.ver', 'casos.ver_costos'])
    expect((await screen.findByText('Cotización')).nextSibling?.textContent).toBe(texto)
  })

  it('quita un gasto recién después de confirmarlo', async () => {
    const llamadas = stubApi({
      ...conPlata(),
      'DELETE /casos/caso-1/gastos/gasto-1': ok({ uuid: 'caso-1' }, 'El gasto se quitó.'),
    })
    abrir(['casos.ver', 'casos.ver_costos', 'casos.pagos'])
    await userEvent.click(await screen.findByRole('button', { name: 'Quitar Grúa de prueba' }))
    expect(llamadas.some(({ clave }) => clave.startsWith('DELETE'))).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Sí, quitarlo' }))
    expect(await screen.findByText('El gasto se quitó.')).toBeVisible()
  })

  it('sin permiso para ver el costo no hay solapa ni datos', async () => {
    stubApi({ 'GET /casos/caso-1': ok(fichaDelCaso) })
    abrir(['casos.ver'])
    expect(await screen.findByText('No tenés permiso para ver esto')).toBeVisible()
    expect(screen.queryByRole('link', { name: 'Pagos y gastos' })).toBeNull()
  })
})
