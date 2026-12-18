import { z } from 'zod'
import { draftRefFromStorageKey, draftStorageKey, type DraftRef } from './draftRef'

export interface DraftConfig<TValue> {
  /** Subirla cada vez que cambia la forma del formulario: los borradores viejos se descartan. */
  version: number
  defaults: TValue
  /** Esquema de FORMA (permisivo con campos vacíos): valida lo que vuelve de localStorage. */
  schema: z.ZodType<TValue>
}

/** Lo que se guarda (y se sube al servidor como `payload`): versión de la forma + valores. */
export const draftPayloadSchema = z.object({
  version: z.number(),
  savedAt: z.string(),
  value: z.record(z.string(), z.unknown()),
})

export type DraftPayload = z.infer<typeof draftPayloadSchema>

const storedDraftSchema = draftPayloadSchema.extend({
  /** Versión del borrador en el servidor (control de concurrencia); falta si nunca se subió. */
  serverVersion: z.number().optional(),
  /** `savedAt` de lo último que se subió: si coincide, no hay nada nuevo para subir. */
  syncedAt: z.string().optional(),
})

export type StoredDraft = z.infer<typeof storedDraftSchema>

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readStoredDraft(ref: DraftRef): StoredDraft | null {
  const raw = localStorage.getItem(draftStorageKey(ref))
  if (raw === null) return null
  try {
    const parsed = storedDraftSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function writeStoredDraft(ref: DraftRef, draft: StoredDraft): void {
  try {
    localStorage.setItem(draftStorageKey(ref), JSON.stringify(draft))
  } catch (error: unknown) {
    // Sin espacio o almacenamiento bloqueado: la carga sigue, solo se pierde el respaldo local.
    console.warn(`No se pudo guardar el borrador "${ref.tipo}:${ref.clave}".`, error)
  }
}

/** Devuelve el borrador guardado mezclado con los defaults, o los defaults si no sirve. */
export function loadDraft<TValue>(
  ref: DraftRef,
  { version, defaults, schema }: DraftConfig<TValue>,
): TValue {
  if (!hasDraft(ref)) return defaults
  const stored = readStoredDraft(ref)
  if (stored?.version !== version) {
    clearDraft(ref)
    return defaults
  }

  const merged = isPlainObject(defaults) ? { ...defaults, ...stored.value } : stored.value
  const parsed = schema.safeParse(merged)
  if (!parsed.success) {
    clearDraft(ref)
    return defaults
  }
  return parsed.data
}

/** Guarda los valores actuales conservando lo que se sabe de la copia del servidor. */
export function saveDraft(ref: DraftRef, version: number, value: object): void {
  if (!isPlainObject(value)) {
    console.warn(`El borrador "${ref.tipo}" no es un objeto de valores: no se guarda.`)
    return
  }
  const previous = readStoredDraft(ref)
  writeStoredDraft(ref, {
    version,
    savedAt: new Date().toISOString(),
    value,
    ...(previous?.serverVersion === undefined ? {} : { serverVersion: previous.serverVersion }),
    ...(previous?.syncedAt === undefined ? {} : { syncedAt: previous.syncedAt }),
  })
}

export function clearDraft(ref: DraftRef): void {
  localStorage.removeItem(draftStorageKey(ref))
}

export function hasDraft(ref: DraftRef): boolean {
  return localStorage.getItem(draftStorageKey(ref)) !== null
}

/** Los borradores locales de `userId` y de nadie más. */
export function listUserDrafts(userId: string): DraftRef[] {
  const refs: DraftRef[] = []
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    const ref = key === null ? null : draftRefFromStorageKey(userId, key)
    if (ref !== null) refs.push(ref)
  }
  return refs
}
