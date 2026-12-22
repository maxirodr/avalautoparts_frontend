import { useState } from 'react'
import type { DraftRef } from '@/shared/forms/draftRef'
import { hasDraft, loadDraft } from '@/shared/forms/draftStorage'
import { casoBorradorSchema, type CasoDelAlta } from './casoFormSchema'

export const TIPO_DE_BORRADOR = 'alta_caso'
export const VERSION_DEL_BORRADOR = 1

/** Los valores con los que abre el formulario: los del borrador, si hay uno sin terminar. */
export function useBorradorDelCaso(ref: DraftRef | null, defaults: CasoDelAlta) {
  const [inicio] = useState(() => {
    if (ref === null) return { valores: defaults, retomado: false }
    const retomado = hasDraft(ref)
    const valores = loadDraft(ref, {
      version: VERSION_DEL_BORRADOR,
      defaults,
      schema: casoBorradorSchema,
    })
    return { valores, retomado: retomado && hasDraft(ref) }
  })
  return inicio
}
