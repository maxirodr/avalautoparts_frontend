import type { z } from 'zod'
import { ResponseShapeError } from './apiErrors'
import {
  paginatedEnvelopeSchema,
  successEnvelopeSchema,
  type ApiPage,
  type ApiSuccess,
} from './envelope'
import { readJson, send, type RequestInput } from './transport'

export interface ApiRequestOptions<TData> extends RequestInput {
  /** Esquema de `data`. Para respuestas 204 usar `z.null()`. */
  schema: z.ZodType<TData>
}

function parseWith<T>(schema: z.ZodType<T>, payload: unknown, status: number, path: string): T {
  const parsed = schema.safeParse(payload)
  if (parsed.success) return parsed.data
  throw new ResponseShapeError(status, `La respuesta de ${path} no tiene la forma esperada.`, {
    cause: parsed.error,
  })
}

/**
 * Salida hacia la API `/api/v1`. Valida la respuesta con zod en el borde
 * y traduce los errores HTTP a clases tipadas (ver `apiErrors.ts`).
 */
export async function apiRequest<TData>(
  path: string,
  { schema, ...input }: ApiRequestOptions<TData>,
): Promise<ApiSuccess<TData>> {
  const response = await send(path, input)
  const payload = await readJson(response)
  const parsed = parseWith(successEnvelopeSchema(schema), payload, response.status, path)
  return { data: parsed.data, message: parsed.message ?? null }
}

/** Un listado paginado del backend: los renglones y en qué página está. */
export async function apiPage<TItem>(
  path: string,
  { itemSchema, signal }: { itemSchema: z.ZodType<TItem>; signal?: AbortSignal },
): Promise<ApiPage<TItem>> {
  const response = await send(path, { signal })
  const payload = await readJson(response)
  const { data, meta } = parseWith(
    paginatedEnvelopeSchema(itemSchema),
    payload,
    response.status,
    path,
  )
  return { items: data, page: meta.current_page, lastPage: meta.last_page, total: meta.total }
}

export interface ConditionalResult<TData> {
  data: TData
  etag: string | null
}

/** GET con ETag para los sondeos: si no cambió nada (304) devuelve lo que ya se tenía. */
export async function apiConditional<TData>(
  path: string,
  {
    schema,
    previous,
    signal,
  }: {
    schema: z.ZodType<TData>
    previous: ConditionalResult<TData> | undefined
    signal?: AbortSignal
  },
): Promise<ConditionalResult<TData>> {
  const etag = previous?.etag ?? null
  const response = await send(path, {
    signal,
    ...(etag === null ? {} : { headers: { 'If-None-Match': etag } }),
  })
  if (response.status === 304 && previous !== undefined) return previous
  const payload = await readJson(response)
  const { data } = parseWith(successEnvelopeSchema(schema), payload, response.status, path)
  return { data, etag: response.headers.get('ETag') }
}
