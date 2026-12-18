import { useEffect, useEffectEvent, useState } from 'react'
import type { DraftRef } from './draftRef'
import { syncDraftToServer } from './draftServer'
import { saveDraft } from './draftStorage'

interface DraftAutosaveOptions {
  version: number
  /** Espera tras el último cambio antes de escribir la copia local. */
  delayMs?: number
  /** Cada cuánto se sube al servidor lo que cambió (ADR-006: 5 segundos). `0` = no subir. */
  serverIntervalMs?: number
  /** `false` pausa el guardado (ej. mientras se envía o tras enviar con éxito). */
  enabled?: boolean
}

export interface DraftAutosaveState {
  /** Aviso no bloqueante para mostrar junto al formulario; `null` si todo va bien. */
  syncMessage: string | null
}

export const DRAFT_CONFLICT_MESSAGE =
  'Este borrador se guardó desde otra pestaña o equipo. Lo que cargaste acá sigue guardado en este equipo.'

/**
 * Guarda `value` mientras el usuario carga, en dos capas (ADR-006): copia local con debounce
 * (y de inmediato si la pestaña se oculta o se cierra) y copia en el servidor cada
 * `serverIntervalMs` con control de versión. Sin `ref` (sin sesión) no guarda nada.
 * Para hidratar usar `loadDraft`; al enviar con éxito, `discardDraft`.
 */
export function useDraftAutosave(
  ref: DraftRef | null,
  value: object,
  { version, delayMs = 500, serverIntervalMs = 5000, enabled = true }: DraftAutosaveOptions,
): DraftAutosaveState {
  const [conflictKey, setConflictKey] = useState<string | null>(null)
  const userId = ref?.userId
  const tipo = ref?.tipo
  const clave = ref?.clave
  const refKey = ref === null ? null : `${ref.userId}:${ref.tipo}:${ref.clave}`
  const active = enabled && ref !== null

  const saveLatest = useEffectEvent(() => {
    if (ref !== null) saveDraft(ref, version, value)
  })

  const uploadLatest = useEffectEvent(async () => {
    if (ref === null || conflictKey === refKey) return
    try {
      if ((await syncDraftToServer(ref)) === 'conflicto') setConflictKey(refKey)
    } catch {
      // Sin señal o servidor caído: la copia local queda y se reintenta en la próxima vuelta.
    }
  })

  useEffect(() => {
    if (!active) return undefined
    const timer = window.setTimeout(() => {
      saveLatest()
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
    }
  }, [active, userId, tipo, clave, version, value, delayMs])

  useEffect(() => {
    if (!active || serverIntervalMs <= 0) return undefined
    let uploading = false
    const timer = window.setInterval(() => {
      if (uploading) return
      uploading = true
      void uploadLatest().finally(() => {
        uploading = false
      })
    }, serverIntervalMs)
    return () => {
      window.clearInterval(timer)
    }
  }, [active, userId, tipo, clave, serverIntervalMs])

  useEffect(() => {
    if (!active) return undefined
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') saveLatest()
    }
    const flush = () => {
      saveLatest()
    }
    document.addEventListener('visibilitychange', flushWhenHidden)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', flushWhenHidden)
      window.removeEventListener('pagehide', flush)
    }
  }, [active])

  return {
    syncMessage: conflictKey !== null && conflictKey === refKey ? DRAFT_CONFLICT_MESSAGE : null,
  }
}
