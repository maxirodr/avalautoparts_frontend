import { useState } from 'react'
import { z } from 'zod'
import type { DraftRef } from '@/shared/forms/draftRef'
import { hasDraft, loadDraft } from '@/shared/forms/draftStorage'
import { casoBorradorSchema, type CasoDelAlta } from './casoFormSchema'

export const TIPO_DE_BORRADOR = 'alta_caso'
export const VERSION_DEL_BORRADOR = 1

/** El servidor guarda el borrador como un arreglo de PHP: los formularios vacíos vuelven como `[]`. */
const delServidor = z.preprocess(
  (valor) =>
    typeof valor === 'object' &&
    valor !== null &&
    'formularios' in valor &&
    Array.isArray(valor.formularios) &&
    valor.formularios.length === 0
      ? { ...valor, formularios: {} }
      : valor,
  casoBorradorSchema,
)

/** Los valores con los que abre el formulario: los del borrador, si hay uno sin terminar. */
export function useBorradorDelCaso(ref: DraftRef | null, defaults: CasoDelAlta) {
  const [inicio] = useState(() => {
    if (ref === null) return { valores: defaults, retomado: false }
    const retomado = hasDraft(ref)
    const valores = loadDraft(ref, {
      version: VERSION_DEL_BORRADOR,
      defaults,
      schema: delServidor,
    })
    return { valores, retomado: retomado && hasDraft(ref) }
  })
  return inicio
}
