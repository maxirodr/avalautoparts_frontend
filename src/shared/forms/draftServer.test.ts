import { act, renderHook } from '@testing-library/react'
import { resetCsrfCookie } from '@/shared/api/csrf'
import type { DraftRef } from './draftRef'
import { syncDraftToServer, uploadUserDrafts } from './draftServer'
import { clearDraft, hasDraft, readStoredDraft, saveDraft } from './draftStorage'
import { DRAFT_CONFLICT_MESSAGE, useDraftAutosave } from './useDraftAutosave'

const REF: DraftRef = { userId: 'usuario-a', tipo: 'caso_alta', clave: 'nuevo' }

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function serverDraft(ref: DraftRef, version: number) {
  return { data: { tipo: ref.tipo, clave: ref.clave, payload: {}, version, updated_at: null } }
}

const fetchMock = vi.fn<typeof fetch>()

function requests(): string[] {
  return fetchMock.mock.calls.map(
    ([url, init]) => `${init?.method ?? 'GET'} ${typeof url === 'string' ? url : '?'}`,
  )
}

function bodyOf(callIndex: number): unknown {
  const body = fetchMock.mock.calls[callIndex]?.[1]?.body
  return typeof body === 'string' ? JSON.parse(body) : null
}

beforeEach(() => {
  resetCsrfCookie()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('syncDraftToServer', () => {
  it('si la carga se confirma mientras sube, el borrador descartado no vuelve', async () => {
    saveDraft(REF, 1, { dominio: 'ZZ999ZZ' })
    fetchMock
      .mockResolvedValueOnce(json(200, { data: null }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockImplementationOnce(() => {
        clearDraft(REF)
        return Promise.resolve(json(200, serverDraft(REF, 1)))
      })

    await syncDraftToServer(REF)

    expect(hasDraft(REF)).toBe(false)
  })

  it('si se confirma antes de mandarlo, tampoco se crea en el servidor', async () => {
    saveDraft(REF, 1, { dominio: 'ZZ999ZZ' })
    fetchMock.mockImplementationOnce(() => {
      clearDraft(REF)
      return Promise.resolve(json(200, { data: null }))
    })

    await expect(syncDraftToServer(REF)).resolves.toBe('al_dia')
    expect(requests()).toEqual(['GET /api/v1/borradores/caso_alta/nuevo'])
  })

  it('la primera subida averigua la versión del servidor (0 si no existe) y manda el payload', async () => {
    saveDraft(REF, 3, { dominio: 'AB123CD' })
    fetchMock
      .mockResolvedValueOnce(json(200, { data: null, message: 'No hay borrador guardado.' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json(200, serverDraft(REF, 1)))

    await expect(syncDraftToServer(REF)).resolves.toBe('subido')

    expect(requests()).toEqual([
      'GET /api/v1/borradores/caso_alta/nuevo',
      'GET /sanctum/csrf-cookie',
      'PUT /api/v1/borradores/caso_alta/nuevo',
    ])
    expect(bodyOf(2)).toMatchObject({
      version: 0,
      payload: { version: 3, value: { dominio: 'AB123CD' } },
    })
    expect(readStoredDraft(REF)?.serverVersion).toBe(1)
  })

  it('sin cambios desde la última subida no vuelve a mandar nada', async () => {
    saveDraft(REF, 1, { dominio: 'AB' })
    fetchMock
      .mockResolvedValueOnce(json(200, { data: null, message: 'No hay borrador guardado.' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json(200, serverDraft(REF, 1)))
    await syncDraftToServer(REF)
    fetchMock.mockClear()

    await expect(syncDraftToServer(REF)).resolves.toBe('al_dia')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('un 409 (otra pestaña guardó primero) conserva la copia local', async () => {
    saveDraft(REF, 1, { dominio: 'AB' })
    fetchMock
      .mockResolvedValueOnce(json(200, serverDraft(REF, 5)))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        json(409, { message: 'Conflicto.', errors: { conflicto: 'version', version: 6 } }),
      )

    await expect(syncDraftToServer(REF)).resolves.toBe('conflicto')
    expect(readStoredDraft(REF)?.value).toEqual({ dominio: 'AB' })
  })
})

describe('uploadUserDrafts', () => {
  it('sube y borra del navegador solo los borradores del usuario que cierra sesión', async () => {
    const otroUsuario: DraftRef = { ...REF, userId: 'usuario-b' }
    saveDraft(REF, 1, { dominio: 'AB' })
    saveDraft(otroUsuario, 1, { dominio: 'CD' })
    fetchMock
      .mockResolvedValueOnce(json(200, { data: null, message: 'No hay borrador guardado.' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json(200, serverDraft(REF, 1)))

    await expect(uploadUserDrafts('usuario-a')).resolves.toBe(0)

    expect(hasDraft(REF)).toBe(false)
    expect(hasDraft(otroUsuario)).toBe(true)
    expect(requests().filter((request) => request.startsWith('PUT'))).toHaveLength(1)
  })

  it('sin conexión deja el borrador guardado bajo su clave y lo cuenta como pendiente', async () => {
    saveDraft(REF, 1, { dominio: 'AB' })
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(uploadUserDrafts('usuario-a')).resolves.toBe(1)
    expect(hasDraft(REF)).toBe(true)
  })
})

describe('useDraftAutosave (copia en el servidor)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('ante un 409 muestra un aviso que no bloquea y conserva lo cargado', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, serverDraft(REF, 2)))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(json(409, { message: 'Conflicto.', errors: { version: 3 } }))
    const { result } = renderHook(() =>
      useDraftAutosave(REF, { dominio: 'AB' }, { version: 1, serverIntervalMs: 5000 }),
    )

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000)
    })

    expect(result.current.syncMessage).toBe(DRAFT_CONFLICT_MESSAGE)
    expect(readStoredDraft(REF)?.value).toEqual({ dominio: 'AB' })
  })
})
