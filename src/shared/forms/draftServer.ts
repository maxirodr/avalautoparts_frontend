import { z } from 'zod'
import { ConflictError } from '@/shared/api/apiErrors'
import { apiRequest } from '@/shared/api/httpClient'
import type { DraftRef } from './draftRef'
import {
  clearDraft,
  draftPayloadSchema,
  hasDraft,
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

function draftPath({ tipo, clave }: DraftRef): string {
  return `/borradores/${encodeURIComponent(tipo)}/${encodeURIComponent(clave)}`
}

/** El borrador del servidor; `null` si todavía no hay (contesta 200 sin datos). */
async function fetchServerDraft(ref: DraftRef) {
  const { data } = await apiRequest(draftPath(ref), { schema: serverDraftSchema.nullable() })
  return data
}

export type DraftSyncResult = 'subido' | 'al_dia' | 'conflicto'

/**
 * Sube la copia local si cambió desde la última subida. Un 409 (otra pestaña guardó primero)
 * deja la copia local intacta: nunca se pisa lo que la persona cargó.
 */
export async function syncDraftToServer(ref: DraftRef): Promise<DraftSyncResult> {
  const stored = readStoredDraft(ref)
  if (stored === null || stored.syncedAt === stored.savedAt) return 'al_dia'

  const version = stored.serverVersion ?? (await fetchServerDraft(ref))?.version ?? 0
  // Se confirmó la carga mientras se averiguaba la versión: subirlo lo volvería a crear en el servidor.
  if (!hasDraft(ref)) return 'al_dia'
  const payload = draftPayloadSchema.parse(stored)
  try {
    const { data } = await apiRequest(draftPath(ref), {
      method: 'PUT',
      body: { payload, version },
      schema: serverDraftSchema,
    })
    // Si mientras subía se confirmó la carga, el borrador ya se descartó: no se lo vuelve a crear.
    const latest = readStoredDraft(ref)
    if (latest !== null) {
      writeStoredDraft(ref, { ...latest, serverVersion: data.version, syncedAt: stored.savedAt })
    }
    return 'subido'
  } catch (error: unknown) {
    if (error instanceof ConflictError) return 'conflicto'
    throw error
  }
}

/**
 * Trae a este equipo el borrador que quedó en el servidor (otra computadora, o la sesión anterior),
 * si acá no hay uno. Con una copia local no hace nada: nunca se pisa lo que la persona cargó.
 */
export async function pullDraftFromServer(ref: DraftRef): Promise<void> {
  if (hasDraft(ref)) return
  const guardado = await fetchServerDraft(ref)
  if (guardado === null) return
  const payload = draftPayloadSchema.safeParse(guardado.payload)
  if (!payload.success || hasDraft(ref)) return
  writeStoredDraft(ref, {
    ...payload.data,
    serverVersion: guardado.version,
    syncedAt: payload.data.savedAt,
  })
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
  await apiRequest(draftPath(ref), { method: 'DELETE', schema: z.unknown() })
}
