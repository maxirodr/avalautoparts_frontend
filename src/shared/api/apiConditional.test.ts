import { z } from 'zod'
import { apiConditional } from './httpClient'

const schema = z.object({ no_leidos: z.number() })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiConditional', () => {
  it('manda el ETag anterior y, con 304, devuelve lo que ya tenía', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { no_leidos: 2 } }), { headers: { ETag: '"a1"' } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 304 }))
    vi.stubGlobal('fetch', fetchMock)

    const primera = await apiConditional('/avisos/resumen', { schema, previous: undefined })
    const segunda = await apiConditional('/avisos/resumen', { schema, previous: primera })

    expect(primera).toEqual({ data: { no_leidos: 2 }, etag: '"a1"' })
    expect(segunda).toBe(primera)
    expect(new Headers(fetchMock.mock.calls[1]?.[1]?.headers).get('If-None-Match')).toBe('"a1"')
  })
})
