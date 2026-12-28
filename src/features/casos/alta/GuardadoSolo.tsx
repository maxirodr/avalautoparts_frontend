import { useState } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { DraftRef } from '@/shared/forms/draftRef'
import { syncDraftToServer } from '@/shared/forms/draftServer'
import { saveDraft } from '@/shared/forms/draftStorage'
import { DRAFT_CONFLICT_MESSAGE, useDraftAutosave } from '@/shared/forms/useDraftAutosave'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { CasoDelAlta } from './casoFormSchema'
import { VERSION_DEL_BORRADOR } from './useBorradorDelCaso'

interface GuardadoSoloProps {
  borrador: DraftRef
  /** Se apaga al mandar el caso, para no dejar un borrador de algo ya guardado. */
  enabled: boolean
}

type Resultado = { tone: 'success' | 'info' | 'error'; message: string } | null

/** Lo que se carga se guarda solo; el botón es para quien quiere irse sabiendo que quedó. */
export function GuardadoSolo({ borrador, enabled }: GuardadoSoloProps) {
  const { control, getValues, formState } = useFormContext<CasoDelAlta>()
  const valores = useWatch({ control })
  const [resultado, setResultado] = useState<Resultado>(null)
  const { syncMessage } = useDraftAutosave(borrador, valores, {
    version: VERSION_DEL_BORRADOR,
    enabled: enabled && formState.isDirty,
  })
  const guardar = async () => {
    saveDraft(borrador, VERSION_DEL_BORRADOR, getValues())
    try {
      const subida = await syncDraftToServer(borrador)
      setResultado(
        subida === 'conflicto'
          ? { tone: 'info', message: DRAFT_CONFLICT_MESSAGE }
          : { tone: 'success', message: 'El borrador quedó guardado.' },
      )
    } catch (error: unknown) {
      const motivo = error instanceof Error ? error.message : ''
      setResultado({
        tone: 'info',
        message: `El borrador quedó guardado en este equipo. ${motivo}`.trim(),
      })
    }
  }

  return (
    <>
      <Button disabled={!enabled} onClick={() => void guardar()}>
        Guardar borrador
      </Button>
      <FormMessage tone={resultado?.tone ?? 'info'} message={resultado?.message ?? syncMessage} />
    </>
  )
}
