import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetCsrfCookie } from '@/shared/api/csrf'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { LoginForm } from './LoginForm'

const sucursales = perfilDePrueba.sucursales
const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  resetCsrfCookie()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderLogin() {
  return renderWithProviders(<LoginForm sucursales={sucursales} destino={undefined} />, {
    path: '/entrar',
    otherRoutes: { '/': <h1>Inicio</h1> },
  })
}

describe('LoginForm', () => {
  it('pide usuario, contraseña y sucursal antes de llamar al servidor', async () => {
    renderLogin()

    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('Escribí tu usuario.')).toBeInTheDocument()
    expect(screen.getByText('Escribí tu contraseña.')).toBeInTheDocument()
    expect(screen.getByText('Elegí la sucursal en la que estás trabajando.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('trae preseleccionada la última sucursal elegida en este equipo', () => {
    localStorage.setItem('aval:ultima-sucursal', 'suc-ruta')
    renderLogin()

    expect(screen.getByLabelText('Sucursal')).toHaveValue('suc-ruta')
  })

  it('en el celular muestra arriba la sucursal recordada, y deja cambiarla', async () => {
    const computadora = window.matchMedia('')
    vi.spyOn(window, 'matchMedia').mockReturnValue(Object.assign(computadora, { matches: true }))
    localStorage.setItem('aval:ultima-sucursal', 'suc-ruta')
    renderLogin()

    expect(screen.getByText('Ruta')).toBeVisible()
    expect(screen.queryByLabelText('Sucursal')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar la sucursal' }))
    expect(screen.getByLabelText('Sucursal')).toHaveValue('suc-ruta')
  })

  it('muestra el mensaje del servidor cuando el usuario o la contraseña no son correctos', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 })).mockResolvedValueOnce(
      jsonResponse(422, {
        message: 'El usuario o la contraseña no son correctos.',
        errors: { usuario: ['El usuario o la contraseña no son correctos.'] },
      }),
    )
    renderLogin()

    await userEvent.type(screen.getByLabelText('Usuario'), 'vendedora.prueba')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'equivocada')
    await userEvent.selectOptions(screen.getByLabelText('Sucursal'), 'suc-centro')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByText('El usuario o la contraseña no son correctos.')).toBeVisible()
  })

  it('al entrar recuerda la sucursal y va al inicio', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(jsonResponse(200, { data: perfilDePrueba, message: 'Bienvenido.' }))
    renderLogin()

    await userEvent.type(screen.getByLabelText('Usuario'), 'vendedora.prueba')
    await userEvent.type(screen.getByLabelText('Contraseña'), 'una-clave-larga')
    await userEvent.selectOptions(screen.getByLabelText('Sucursal'), 'suc-centro')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument()
    expect(localStorage.getItem('aval:ultima-sucursal')).toBe('suc-centro')
  })
})
