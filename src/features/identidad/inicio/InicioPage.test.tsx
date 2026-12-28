import { screen } from '@testing-library/react'
import { perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { ok, stubApi } from '@/test/stubApi'
import { rutaDeApertura } from './destinosDeInicio'
import { InicioPage } from './InicioPage'

const usuarios = { clave: 'usuarios', nombre: 'Usuarios' }
const sinPantalla = { clave: 'sin_pantalla', nombre: 'Sin pantalla' }

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('InicioPage', () => {
  it('muestra solo los accesos que tienen pantalla y los números que mandó el servidor', async () => {
    stubApi({
      'GET /identidad/inicio': ok({
        abre: usuarios,
        accesos: [sinPantalla, usuarios],
        numeros: [
          {
            clave: 'autorizaciones_pendientes',
            nombre: 'Pedidos esperando tu autorización',
            valor: 4,
            acceso: null,
          },
        ],
      }),
    })
    renderWithProviders(<InicioPage />, { perfil: perfilDePrueba })

    expect(await screen.findByRole('link', { name: 'Usuarios' })).toHaveAttribute(
      'href',
      '/usuarios',
    )
    expect(screen.queryByText('Sin pantalla')).toBeNull()
    expect(
      screen.getByRole('link', { name: 'Pedidos esperando tu autorización 4' }),
    ).toHaveAttribute('href', '/autorizaciones')
  })

  it('sin accesos ni números lo dice, en lugar de dejar la pantalla vacía', async () => {
    stubApi({ 'GET /identidad/inicio': ok({ abre: null, accesos: [sinPantalla], numeros: [] }) })
    renderWithProviders(<InicioPage />, { perfil: perfilDePrueba })

    expect(await screen.findByText('Todavía no hay nada para mostrarte acá')).toBeVisible()
    expect(screen.getByRole('link', { name: 'Ir a Mi cuenta' })).toHaveAttribute(
      'href',
      '/mi-cuenta',
    )
    expect(screen.queryByRole('navigation', { name: 'Lo que hago todo el día' })).toBeNull()
  })
})

describe('rutaDeApertura', () => {
  it('abre en la pantalla de su trabajo solo si existe; si no, en el inicio', () => {
    const vacio = { accesos: [], numeros: [] }
    expect(rutaDeApertura({ ...vacio, abre: usuarios })).toBe('/usuarios')
    expect(rutaDeApertura({ ...vacio, abre: sinPantalla })).toBe('/')
    expect(rutaDeApertura({ ...vacio, abre: null })).toBe('/')
    expect(rutaDeApertura(undefined)).toBe('/')
  })
})
