import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, pagina, stubApi } from '@/test/stubApi'
import { ActividadPage } from './ActividadPage'

const RAIZ = '/identidad/actividad'
const registro = {
  id: 7,
  fecha: '2026-10-06T10:12:00Z',
  persona: { uuid: 'per-1', nombre: 'Persona Prueba' },
  accion: 'auth.login',
  descripcion: 'Entró al sistema',
  resultado: 'ok',
  excepcion: false,
  ingreso: true,
  desde: { ip: '127.0.0.1', dispositivo: 'Mozilla/5.0 (Linux; Android 14)', sucursal: 'Centro' },
  detalle: null,
}
const lecturas = {
  [`GET ${RAIZ}`]: pagina([registro]),
  [`GET ${RAIZ}/personas`]: ok([
    { uuid: 'per-1', nombre: 'Persona Prueba' },
    { uuid: 'per-2', nombre: 'Persona Sin Movimientos' },
  ]),
  [`GET ${RAIZ}/acciones`]: ok([{ accion: 'auth.login', etiqueta: 'Entró al sistema' }]),
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ActividadPage', () => {
  it('arranca en las excepciones y filtra por categoría y por cualquier persona, esté o no en lo que se ve', async () => {
    const llamadas = stubApi(lecturas)
    renderWithProviders(<ActividadPage />, { perfil: perfilDePrueba })
    expect(await screen.findByText('Centro · un celular Android · 127.0.0.1')).toBeVisible()

    await userEvent.click(screen.getByRole('button', { name: 'Ingresos al sistema' }))
    await userEvent.selectOptions(screen.getByLabelText('Persona'), 'per-2')

    const consultas = llamadas.filter(({ clave }) => clave === `GET ${RAIZ}`)
    expect(consultas.map(({ query }) => [query.get('categoria'), query.get('persona')])).toEqual([
      ['excepciones', null],
      ['ingresos', null],
      ['ingresos', 'per-2'],
    ])
    expect(llamadas.some(({ clave }) => clave === 'GET /identidad/usuarios')).toBe(false)
  })

  it('exporta con los mismos filtros que se están viendo', async () => {
    const llamadas = stubApi({
      ...lecturas,
      [`GET ${RAIZ}/exportar`]: () => new Response('xlsx'),
    })
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }),
    )
    renderWithProviders(<ActividadPage />, { perfil: perfilDePrueba })
    await screen.findByRole('table', { name: 'Registro de actividad' })
    await userEvent.click(screen.getByRole('button', { name: 'Exportar a Excel' }))

    await vi.waitFor(() => {
      const exportada = llamadas.find(({ clave }) => clave === `GET ${RAIZ}/exportar`)
      expect(exportada?.query.get('categoria')).toBe('excepciones')
    })
  })

  it('el error de fechas del servidor queda en el campo, sin tapar la pantalla', async () => {
    stubApi({
      ...lecturas,
      [`GET ${RAIZ}`]: ({ query }) =>
        query.has('hasta')
          ? jsonResponse(422, {
              message: 'Revisá.',
              errors: { hasta: ['La fecha «hasta» no puede ser anterior a «desde».'] },
            })
          : pagina([registro])(),
    })
    renderWithProviders(<ActividadPage />, { perfil: perfilDePrueba })
    await screen.findByRole('table', { name: 'Registro de actividad' })
    await userEvent.type(screen.getByLabelText('Hasta'), '2026-01-01')

    expect(
      await screen.findByText('La fecha «hasta» no puede ser anterior a «desde».'),
    ).toBeVisible()
    expect(screen.getByLabelText('Hasta')).toHaveAttribute('aria-invalid', 'true')
  })
})
