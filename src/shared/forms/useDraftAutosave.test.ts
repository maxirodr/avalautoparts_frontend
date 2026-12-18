import { act, renderHook } from '@testing-library/react'
import { z } from 'zod'
import type { DraftRef } from './draftRef'
import { clearDraft, hasDraft, loadDraft } from './draftStorage'
import { useDraftAutosave } from './useDraftAutosave'

const REF: DraftRef = { userId: 'usuario-a', tipo: 'caso_alta', clave: 'nuevo' }
const STORAGE_KEY = 'aval:borrador:usuario-a:caso_alta:nuevo'
const schema = z.object({ dominio: z.string(), marca: z.string(), observaciones: z.string() })
type Valores = z.infer<typeof schema>
const defaults: Valores = { dominio: '', marca: '', observaciones: '' }
const sinServidor = { version: 1, serverIntervalMs: 0 }

describe('useDraftAutosave (copia local)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('guarda el valor tras el debounce y se recupera al hidratar', () => {
    const { rerender } = renderHook(
      ({ value }) => {
        useDraftAutosave(REF, value, sinServidor)
      },
      { initialProps: { value: defaults } },
    )

    rerender({ value: { ...defaults, dominio: 'AA123BB' } })
    expect(hasDraft(REF)).toBe(false)
    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(loadDraft(REF, { version: 1, defaults, schema })).toEqual({
      ...defaults,
      dominio: 'AA123BB',
    })
  })

  it('guarda de inmediato cuando la página se cierra, sin esperar el debounce', () => {
    renderHook(() => {
      useDraftAutosave(REF, { ...defaults, marca: 'Ford' }, sinServidor)
    })

    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })

    expect(loadDraft(REF, { version: 1, defaults, schema }).marca).toBe('Ford')
  })

  it('no guarda cuando está deshabilitado ni cuando no hay sesión', () => {
    renderHook(() => {
      useDraftAutosave(REF, { ...defaults, marca: 'Fiat' }, { ...sinServidor, enabled: false })
      useDraftAutosave(null, { ...defaults, marca: 'Fiat' }, sinServidor)
    })

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(hasDraft(REF)).toBe(false)
    expect(localStorage.length).toBe(0)
  })

  it('el borrador de un usuario no lo ve otro usuario en el mismo equipo', () => {
    renderHook(() => {
      useDraftAutosave(REF, { ...defaults, dominio: 'AB123CD' }, sinServidor)
    })
    act(() => {
      vi.advanceTimersByTime(500)
    })

    const otroUsuario: DraftRef = { ...REF, userId: 'usuario-b' }
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(loadDraft(otroUsuario, { version: 1, defaults, schema })).toEqual(defaults)
  })
})

describe('loadDraft', () => {
  it('mezcla con los defaults los campos que el borrador no tenía', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, savedAt: '2026-12-18T10:00:00Z', value: { dominio: 'AB' } }),
    )

    expect(loadDraft(REF, { version: 2, defaults, schema })).toEqual({ ...defaults, dominio: 'AB' })
  })

  it('descarta el borrador si la versión del esquema no coincide', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, savedAt: '2026-12-18T10:00:00Z', value: { dominio: 'AB' } }),
    )

    expect(loadDraft(REF, { version: 2, defaults, schema })).toEqual(defaults)
    expect(hasDraft(REF)).toBe(false)
  })

  it('descarta el borrador corrupto o con tipos que no respetan el esquema', () => {
    localStorage.setItem(STORAGE_KEY, '{no es json')
    expect(loadDraft(REF, { version: 1, defaults, schema })).toEqual(defaults)

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, savedAt: '2026-12-18T10:00:00Z', value: { dominio: 42 } }),
    )
    expect(loadDraft(REF, { version: 1, defaults, schema })).toEqual(defaults)
  })

  it('clearDraft borra la clave', () => {
    localStorage.setItem(STORAGE_KEY, '{}')
    clearDraft(REF)
    expect(hasDraft(REF)).toBe(false)
  })

  it('rechaza tipos y claves que el backend no acepta', () => {
    expect(() => hasDraft({ ...REF, tipo: 'Caso Alta' })).toThrow('Tipo de borrador inválido')
    expect(() => hasDraft({ ...REF, clave: 'a:b' })).toThrow('Clave de borrador inválida')
  })
})
