import { screen } from '@testing-library/react'
import type { Permission } from '@/app/permissions/permission'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { QuienRecibeElReclamoDeFacturas } from './QuienRecibeElReclamoDeFacturas'

const nadie = { tipo: 'factura_faltante', personas: [], roles: [], permisos: [] }
const TITULO = 'A quién se le avisa el reclamo de facturas de compra'

function mostrar(permisos: Permission[]) {
  const llamadas = stubApi({ 'GET /avisos/suscripciones/factura_faltante': ok(nadie) })
  renderWithProviders(<QuienRecibeElReclamoDeFacturas />, {
    perfil: { ...perfilDePrueba, permisos },
  })
  return llamadas
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('QuienRecibeElReclamoDeFacturas', () => {
  it('quien maneja los pagos ve a quién se avisa y puede cambiarlo', async () => {
    mostrar(['casos.ver_costos', 'casos.pagos'])

    expect(await screen.findByRole('region', { name: TITULO })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Cambiar a quién se avisa' })).toBeVisible()
  })

  it('quien consulta los avisos lo ve, sin poder cambiarlo', async () => {
    mostrar(['casos.ver_costos', 'avisos.consultar'])

    expect(await screen.findByRole('region', { name: TITULO })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Cambiar a quién se avisa' })).toBeNull()
  })

  it('a quien solo ve los costos no le muestra nada ni lo pide', () => {
    const llamadas = mostrar(['casos.ver_costos'])

    expect(screen.queryByRole('region', { name: TITULO })).toBeNull()
    expect(llamadas).toHaveLength(0)
  })
})
