import { act, renderHook } from '@testing-library/react'
import { z } from 'zod'
import { clearDraft, hasDraft, loadDraft } from './draftStorage'
import { useDraftAutosave } from './useDraftAutosave'

const KEY = 'caso-alta'
const schema = z.object({ dominio: z.string(), marca: z.string(), observaciones: z.string() })
type Valores = z.infer<typeof schema>
const defaults: Valores = { dominio: '', marca: '', observaciones: '' }

describe('useDraftAutosave', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('guarda el valor tras el debounce y se recupera al hidratar', () => {
    const { rerender } = renderHook(
      ({ value }) => {
        useDraftAutosave(KEY, value, { version: 1 })
      },
      {
        initialProps: { value: defaults },
      },
    )

    rerender({ value: { ...defaults, dominio: 'AA123BB' } })
    expect(hasDraft(KEY)).toBe(false)
    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(loadDraft(KEY, { version: 1, defaults, schema })).toEqual({
      ...defaults,
      dominio: 'AA123BB',
    })
  })

  it('guarda de inmediato cuando la página se cierra, sin esperar el debounce', () => {
    renderHook(() => {
      useDraftAutosave(KEY, { ...defaults, marca: 'Ford' }, { version: 1 })
    })

    act(() => {
      window.dispatchEvent(new Event('pagehide'))
    })

    expect(loadDraft(KEY, { version: 1, defaults, schema }).marca).toBe('Ford')
  })

  it('no guarda cuando está deshabilitado', () => {
    renderHook(() => {
      useDraftAutosave(KEY, { ...defaults, marca: 'Fiat' }, { version: 1, enabled: false })
    })

    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(hasDraft(KEY)).toBe(false)
  })
})

describe('loadDraft', () => {
  it('mezcla con los defaults los campos que el borrador no tenía', () => {
    localStorage.setItem(
      `aval:borrador:${KEY}`,
      JSON.stringify({ version: 2, savedAt: '2026-12-18T10:00:00Z', value: { dominio: 'AB' } }),
    )

    expect(loadDraft(KEY, { version: 2, defaults, schema })).toEqual({ ...defaults, dominio: 'AB' })
  })

  it('descarta el borrador si la versión del esquema no coincide', () => {
    localStorage.setItem(
      `aval:borrador:${KEY}`,
      JSON.stringify({ version: 1, savedAt: '2026-12-18T10:00:00Z', value: { dominio: 'AB' } }),
    )

    expect(loadDraft(KEY, { version: 2, defaults, schema })).toEqual(defaults)
    expect(hasDraft(KEY)).toBe(false)
  })

  it('descarta el borrador corrupto o con tipos que no respetan el esquema', () => {
    localStorage.setItem(`aval:borrador:${KEY}`, '{no es json')
    expect(loadDraft(KEY, { version: 1, defaults, schema })).toEqual(defaults)

    localStorage.setItem(
      `aval:borrador:${KEY}`,
      JSON.stringify({ version: 1, savedAt: '2026-12-18T10:00:00Z', value: { dominio: 42 } }),
    )
    expect(loadDraft(KEY, { version: 1, defaults, schema })).toEqual(defaults)
  })

  it('clearDraft borra la clave', () => {
    localStorage.setItem(`aval:borrador:${KEY}`, '{}')
    clearDraft(KEY)
    expect(hasDraft(KEY)).toBe(false)
  })
})
