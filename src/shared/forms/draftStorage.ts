import { z } from 'zod'

const STORAGE_PREFIX = 'aval:borrador:'

export interface DraftConfig<TValue> {
  /** Subirla cada vez que cambia la forma del formulario: los borradores viejos se descartan. */
  version: number
  defaults: TValue
  /** Esquema de FORMA (permisivo con campos vacíos): valida lo que vuelve de localStorage. */
  schema: z.ZodType<TValue>
}

const storedDraftSchema = z.object({
  version: z.number(),
  savedAt: z.string(),
  value: z.record(z.string(), z.unknown()),
})

function storageKey(key: string): string {
  return `${STORAGE_PREFIX}${key}`
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Devuelve el borrador guardado mezclado con los defaults, o los defaults si no sirve. */
export function loadDraft<TValue>(
  key: string,
  { version, defaults, schema }: DraftConfig<TValue>,
): TValue {
  const raw = localStorage.getItem(storageKey(key))
  if (raw === null) return defaults

  let stored: unknown
  try {
    stored = JSON.parse(raw)
  } catch {
    clearDraft(key)
    return defaults
  }

  const envelope = storedDraftSchema.safeParse(stored)
  if (!envelope.success || envelope.data.version !== version) {
    clearDraft(key)
    return defaults
  }

  const merged = isPlainObject(defaults)
    ? { ...defaults, ...envelope.data.value }
    : envelope.data.value
  const parsed = schema.safeParse(merged)
  if (!parsed.success) {
    clearDraft(key)
    return defaults
  }
  return parsed.data
}

export function saveDraft(key: string, version: number, value: unknown): void {
  const payload = JSON.stringify({ version, savedAt: new Date().toISOString(), value })
  try {
    localStorage.setItem(storageKey(key), payload)
  } catch (error: unknown) {
    // Sin espacio o almacenamiento bloqueado: la carga sigue, solo se pierde el respaldo local.
    console.warn(`No se pudo guardar el borrador "${key}".`, error)
  }
}

export function clearDraft(key: string): void {
  localStorage.removeItem(storageKey(key))
}

export function hasDraft(key: string): boolean {
  return localStorage.getItem(storageKey(key)) !== null
}
