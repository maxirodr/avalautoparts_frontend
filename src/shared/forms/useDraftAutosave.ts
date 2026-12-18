import { useEffect, useEffectEvent } from 'react'
import { saveDraft } from './draftStorage'

interface DraftAutosaveOptions {
  version: number
  /** Espera tras el último cambio antes de escribir. */
  delayMs?: number
  /** `false` pausa el guardado (ej. mientras se envía o tras enviar con éxito). */
  enabled?: boolean
}

/**
 * Guarda `value` en localStorage mientras el usuario carga. Escribe con debounce y además
 * de inmediato si la pestaña se oculta o se cierra (corte de luz, cambio de app en el celular).
 * Para hidratar usar `loadDraft`; al enviar con éxito, `clearDraft`.
 */
export function useDraftAutosave(
  key: string,
  value: unknown,
  { version, delayMs = 500, enabled = true }: DraftAutosaveOptions,
): void {
  const saveLatest = useEffectEvent(() => {
    saveDraft(key, version, value)
  })

  useEffect(() => {
    if (!enabled) return undefined
    const timer = window.setTimeout(() => {
      saveDraft(key, version, value)
    }, delayMs)
    return () => {
      window.clearTimeout(timer)
    }
  }, [key, version, value, delayMs, enabled])

  useEffect(() => {
    if (!enabled) return undefined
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
  }, [enabled])
}
