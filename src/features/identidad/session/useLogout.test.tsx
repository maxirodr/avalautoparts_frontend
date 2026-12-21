import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { resetCsrfCookie } from '@/shared/api/csrf'
import { hasDraft, saveDraft } from '@/shared/forms/draftStorage'
import { jsonResponse, perfilDePrueba, renderWithProviders } from '@/test/renderWithProviders'
import { useLogout } from './useLogout'

const fetchMock = vi.fn<typeof fetch>()
const borrador = { userId: perfilDePrueba.uuid, tipo: 'caso_alta', clave: 'nuevo' }

function BotonSalir() {
  const salir = useLogout()
  return (
    <button
      type="button"
      onClick={() => {
        salir.mutate()
      }}
    >
      Cerrar sesión
    </button>
  )
}

function llamadas(): string[] {
  return fetchMock.mock.calls.map(
    ([url, init]) => `${init?.method ?? 'GET'} ${typeof url === 'string' ? url : '?'}`,
  )
}

beforeEach(() => {
  resetCsrfCookie()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useLogout', () => {
  it('sube los borradores locales antes de cerrar la sesión y los borra del equipo', async () => {
    saveDraft(borrador, 1, { dominio: 'AB123CD' })
    fetchMock
      .mockResolvedValueOnce(jsonResponse(200, { data: null }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        jsonResponse(200, { data: { tipo: 'caso_alta', clave: 'nuevo', payload: {}, version: 1 } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    renderWithProviders(<BotonSalir />, {
      perfil: perfilDePrueba,
      path: '/mi-cuenta',
      otherRoutes: { '/entrar': <h1>Entrar</h1> },
    })

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(llamadas()).toEqual([
      'GET /api/v1/borradores/caso_alta/nuevo',
      'GET /sanctum/csrf-cookie',
      'PUT /api/v1/borradores/caso_alta/nuevo',
      'POST /api/v1/identidad/logout',
    ])
    expect(hasDraft(borrador)).toBe(false)
  })

  it('no toca los borradores de otro usuario del mismo equipo', async () => {
    const ajeno = { ...borrador, userId: 'otro-usuario' }
    saveDraft(ajeno, 1, { dominio: 'ZZ999ZZ' })
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    renderWithProviders(<BotonSalir />, {
      perfil: perfilDePrueba,
      path: '/mi-cuenta',
      otherRoutes: { '/entrar': <h1>Entrar</h1> },
    })

    await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(llamadas()).toEqual(['GET /sanctum/csrf-cookie', 'POST /api/v1/identidad/logout'])
    expect(hasDraft(ajeno)).toBe(true)
  })
})
