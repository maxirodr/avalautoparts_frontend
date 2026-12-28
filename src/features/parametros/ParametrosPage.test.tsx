import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { ParametrosPage } from './ParametrosPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

const comun = { modulo: 'casos', mientras_sin_definir: null, vigente_desde: '2026-12-01T10:00:00Z' }
const reclamo: Record<string, string | number | null> = {
  ...comun,
  clave: 'casos.reclamo_factura_dias',
  tipo: 'dias',
  descripcion: 'Días para reclamar la factura',
  valor: null,
  mientras_sin_definir: 'El reclamo está apagado.',
}
const avisos = {
  ...comun,
  clave: 'tramites.avisos',
  modulo: 'tramites',
  tipo: 'lista',
  descripcion: 'Días antes en que se avisa',
  valor: [90, 30],
}
const tipos = {
  ...comun,
  clave: 'predio.tipos',
  modulo: 'predio',
  tipo: 'lista',
  descripcion: 'Tipos con patente pintada',
  valor: ['baja_04c', 'baja_04cam'],
}

describe('ParametrosPage', () => {
  it('a quien solo consulta le muestra los valores, sin nada para cambiar', async () => {
    stubApi({ 'GET /parametros': ok([reclamo, avisos, tipos]) })
    renderWithProviders(<ParametrosPage />, {
      perfil: { ...perfilDePrueba, permisos: ['identidad.consultar'] },
      path: '/parametros',
      entry: '/parametros',
    })

    expect(await screen.findByText('El reclamo está apagado.')).toBeVisible()
    expect(screen.queryByRole('button', { name: /^Cambiar: / })).toBeNull()
  })

  it('muestra lo que falta definir con lo que deja apagado, y lo carga', async () => {
    let actual = reclamo
    const llamadas = stubApi({
      'GET /parametros': () => ok([actual, avisos, tipos])(),
      'PUT /parametros/casos.reclamo_factura_dias': () => {
        actual = { ...reclamo, valor: 10, mientras_sin_definir: null }
        return ok(actual, 'Se guardó el valor. Rige desde ahora.')()
      },
    })
    renderWithProviders(<ParametrosPage />, {
      perfil: { ...perfilDePrueba, permisos: ['parametros.editar'] },
      path: '/parametros',
      entry: '/parametros',
    })
    expect(await screen.findByText('El reclamo está apagado.')).toBeVisible()
    expect(screen.getByText('90, 30')).toBeVisible()
    expect(screen.getByText('04C, 04CAM')).toBeVisible()
    expect(screen.queryByRole('button', { name: /patente pintada/ })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /reclamar la factura/ }))
    const ventana = within(screen.getByRole('dialog'))
    expect(ventana.getByLabelText('Valor')).toHaveValue('')
    await userEvent.type(ventana.getByLabelText('Valor'), 'diez')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))
    expect(llamadas.some(({ clave }) => clave.startsWith('PUT'))).toBe(false)
    await userEvent.clear(ventana.getByLabelText('Valor'))
    await userEvent.type(ventana.getByLabelText('Valor'), '10')
    await userEvent.click(ventana.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Se guardó el valor. Rige desde ahora.')).toBeVisible()
    expect(await screen.findByText('10 días')).toBeVisible()
    expect(llamadas.find(({ clave }) => clave.startsWith('PUT'))?.body).toEqual({
      valor: 10,
      motivo: null,
    })
  })
})
