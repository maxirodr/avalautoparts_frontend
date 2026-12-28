import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Permission } from '@/app/permissions/permission'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { casoEnBandeja, opcionesDeCasos, porIdentificar, resumenDeCasos } from '../casosDePrueba'
import { BandejaDeCasosPage } from './BandejaDeCasosPage'

const lecturas = {
  'GET /casos': pagina([porIdentificar, casoEnBandeja]),
  'GET /casos/resumen': ok(resumenDeCasos),
  'GET /casos/opciones': ok(opcionesDeCasos),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const abrir = (permisos: Permission[] = ['casos.ver'], entry = '/casos') =>
  renderWithProviders(<BandejaDeCasosPage />, {
    perfil: { ...perfilDePrueba, permisos },
    path: '/casos',
    entry,
  })

describe('BandejaDeCasosPage', () => {
  it('muestra en qué está cada caso, su trámite, dónde está y qué le falta', async () => {
    stubApi(lecturas)
    abrir()

    const renglon = await screen.findByRole('row', { name: /4005/ })
    for (const texto of ['Llegó al predio', 'Enviada', 'La Loma · A-2', 'Factura del proveedor']) {
      expect(within(renglon).getByText(texto)).toBeVisible()
    }
    const sinRp = screen.getByRole('row', { name: /Sin RP/ })
    expect(within(sinRp).getByText('Por identificar')).toBeVisible()
    expect(within(sinRp).getByText('Sin iniciar')).toBeVisible()
  })

  it('filtrar por estado, movimiento y predio pide esos casos, y queda en la dirección', async () => {
    const llamadas = stubApi(lecturas)
    const { router } = abrir()
    await userEvent.click(await screen.findByRole('button', { name: /Llegó al predio 3/ }))
    await userEvent.click(screen.getByRole('button', { name: /La Loma 3/ }))
    await userEvent.click(screen.getByRole('button', { name: /Complicados 1/ }))

    const ultima = llamadas.filter(({ clave }) => clave === 'GET /casos').at(-1)?.query
    expect(ultima?.getAll('movimiento[]')).toEqual(['llegada'])
    expect(ultima?.get('ubicacion')).toBe('ubi-1')
    expect(ultima?.get('complicado')).toBe('1')
    expect(router.state.location.search).toContain('ubicacion=ubi-1')
  })

  it('busca al confirmar, no en cada letra', async () => {
    const llamadas = stubApi(lecturas)
    abrir()
    await userEvent.type(await screen.findByRole('searchbox'), 'ZZ999')
    const pedidas = () => llamadas.filter(({ clave }) => clave === 'GET /casos')
    expect(pedidas()).toHaveLength(1)
    await userEvent.keyboard('{Enter}')
    expect(pedidas().at(-1)?.query.get('buscar')).toBe('ZZ999')
  })

  it('el pago y la factura solo se ofrecen a quien ve los costos, y el alta a quien la hace', async () => {
    stubApi(lecturas)
    const { unmount } = abrir()
    await screen.findByRole('row', { name: /4005/ })
    expect(screen.queryByLabelText('Estado de pago')).toBeNull()
    expect(screen.queryByRole('link', { name: 'Nuevo caso' })).toBeNull()
    unmount()

    abrir(['casos.ver', 'casos.ver_costos', 'casos.crear'])
    expect(await screen.findByLabelText('Estado de pago')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Nuevo caso' })).toBeVisible()
  })

  it('sin permiso y sin resultados se dicen', async () => {
    stubApi({ ...lecturas, 'GET /casos': () => jsonResponse(403, { message: 'No.' }) })
    const { unmount } = abrir()
    expect(await screen.findByText('No tenés permiso para ver esto')).toBeVisible()
    unmount()

    stubApi({ ...lecturas, 'GET /casos': pagina([]) })
    abrir()
    expect(await screen.findByText('No hay casos con esos filtros')).toBeVisible()
  })
})
