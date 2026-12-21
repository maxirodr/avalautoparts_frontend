import { useEffect, useState } from 'react'
import type { DraftRef } from './draftRef'
import { pullDraftFromServer } from './draftServer'

/**
 * Antes de abrir el formulario: trae el borrador del servidor si en este equipo no está. Sin señal
 * se abre igual, con lo que haya acá. `true` cuando ya se puede llamar a `loadDraft`.
 */
export function useDraftReady(ref: DraftRef | null): boolean {
  const refKey = ref === null ? '' : `${ref.userId}:${ref.tipo}:${ref.clave}`
  const [readyKey, setReadyKey] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    const [userId = '', tipo = '', clave = ''] = refKey.split(':')
    const pulling = refKey === '' ? Promise.resolve() : pullDraftFromServer({ userId, tipo, clave })
    pulling
      .catch((error: unknown) => {
        console.warn(`No se pudo traer el borrador "${tipo}:${clave}".`, error)
      })
      .finally(() => {
        if (active) setReadyKey(refKey)
      })
    return () => {
      active = false
    }
  }, [refKey])

  return readyKey === refKey
}
