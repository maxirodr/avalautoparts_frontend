import { z } from 'zod'
import { ApiError, ConflictError } from '@/shared/api/apiErrors'
import { apiRequest } from '@/shared/api/httpClient'
import type { DraftRef } from './draftRef'
import {
  clearDraft,
  draftPayloadSchema,
  listUserDrafts,
  readStoredDraft,
  writeStoredDraft,
} from './draftStorage'

const serverDraftSchema = z.object({
  tipo: z.string(),
  clave: z.string(),
  payload: z.unknown(),
  version: z.number(),
  updated_at: z.string().nullish(),
})

const NOT_FOUND = 404

function draftPath({ tipo, clave }: DraftRef): string {
  return `/borradores/${encodeURIComponent(tipo)}/${encodeURIComponent(clave)}`
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === NOT_FOUND
}

/** Versión del borrador en el servidor; 0 si todavía no existe. */
async function fetchServerVersion(ref: DraftRef): Promise<number> {
  try {
    const { data } = await apiRequest(draftPath(ref), { schema: serverDraftSchema })
    return data.version
  } catch (error: unknown) {
    if (isNotFound(error)) return 0
    throw error
  }
}

export type DraftSyncResult = 'subido' | 'al_dia' | 'conflicto'

/**
 * Sube la copia local si cambió desde la última subida. Un 409 (otra pestaña guardó primero)
 * deja la copia local intacta: nunca se pisa lo que la persona cargó.
 */
export async function syncDraftToServer(ref: DraftRef): Promise<DraftSyncResult> {
  const stored = readStoredDraft(ref)
  if (stored === null || stored.syncedAt === stored.savedAt) return 'al_dia'

  const version = stored.serverVersion ?? (await fetchServerVersion(ref))
  const payload = draftPayloadSchema.parse(stored)
  try {
    const { data } = await apiRequest(draftPath(ref), {
      method: 'PUT',
      body: { payload, version },
      schema: serverDraftSchema,
    })
    const latest = readStoredDraft(ref) ?? stored
    writeStoredDraft(ref, { ...latest, serverVersion: data.version, syncedAt: stored.savedAt })
    return 'subido'
  } catch (error: unknown) {
    if (error instanceof ConflictError) return 'conflicto'
    throw error
  }
}

/**
 * Al cerrar sesión: sube cada borrador local del usuario y borra del navegador los que quedaron
 * en el servidor. Los que no se pudieron subir quedan bajo su clave (invisibles para otro usuario).
 * Devuelve cuántos quedaron sin subir.
 */
export async function uploadUserDrafts(userId: string): Promise<number> {
  let pending = 0
  for (const ref of listUserDrafts(userId)) {
    try {
      const result = await syncDraftToServer(ref)
      if (result === 'conflicto') pending += 1
      else clearDraft(ref)
    } catch {
      pending += 1
    }
  }
  return pending
}

/** Descarta el borrador en las dos capas (al confirmar la carga con éxito). */
export async function discardDraft(ref: DraftRef): Promise<void> {
  clearDraft(ref)
  try {
    await apiRequest(draftPath(ref), { method: 'DELETE', schema: z.unknown() })
  } catch (error: unknown) {
    if (!isNotFound(error)) throw error
  }
}
