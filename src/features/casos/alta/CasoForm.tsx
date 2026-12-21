import type { ReactNode } from 'react'
import { FormProvider } from 'react-hook-form'
import type { DraftRef } from '@/shared/forms/draftRef'
import { discardDraft } from '@/shared/forms/draftServer'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { ApiSuccess } from '@/shared/api/envelope'
import type { OpcionesDeCasos } from '../api/casosApi'
import type { FichaDelCaso } from '../api/fichaApi'
import { useCambiarCaso } from '../useCasos'
import { CasoFields } from './CasoFields'
import { CAMPOS_DEL_CASO, casoFormSchema, type CasoDelAlta } from './casoFormSchema'
import { FormulariosFields } from './FormulariosFields'
import { GuardadoSolo } from './GuardadoSolo'
import { PiezasPedidasFields } from './PiezasPedidasFields'
import { RetiroFields } from './RetiroFields'
import { useBorradorDelCaso } from './useBorradorDelCaso'
import { pedidoDelCaso } from './valoresDelCaso'
import { VehiculoFields } from './VehiculoFields'

interface CasoFormProps {
  opciones: OpcionesDeCasos
  valores: CasoDelAlta
  /** `null`: corregir un caso no deja borrador. */
  borrador: DraftRef | null
  accion: string
  mandar: (pedido: object) => Promise<ApiSuccess<FichaDelCaso>>
  /** Lo que viene después de guardar; el formulario queda bloqueado hasta que termina. */
  onDone: (resultado: ApiSuccess<FichaDelCaso>) => void
  onEmpezarDeNuevo?: () => void
  children?: ReactNode
}

/** El formulario del caso: sirve para el alta, para completar uno sin identificar y para corregir. */
export function CasoForm(props: CasoFormProps) {
  const { opciones, borrador, accion, mandar, onDone, onEmpezarDeNuevo, children } = props
  const { valores, retomado } = useBorradorDelCaso(borrador, props.valores)
  const form = useZodForm(casoFormSchema, { defaultValues: valores })
  const guardar = useCambiarCaso(mandar)
  const ocupado = guardar.isPending || guardar.isSuccess

  const onSubmit = form.handleSubmit((caso) => {
    const tipo = opciones.tipos_caso.find(({ valor }) => valor === caso.tipo_caso)
    const partes = (tipo?.formularios ?? []).map(({ parte }) => parte)
    guardar.mutate(pedidoDelCaso(caso, partes, borrador?.clave ?? null), {
      onSuccess: (resultado) => {
        if (borrador !== null) descartar(borrador)
        onDone(resultado)
      },
      onError: (error) => {
        showServerError(error, form.setError, CAMPOS_DEL_CASO)
      },
    })
  })

  return (
    <FormProvider {...form}>
      <form className="casos-form" noValidate onSubmit={(event) => void onSubmit(event)}>
        {retomado && borrador !== null ? (
          <div className="casos-retomado">
            <FormMessage tone="info" message="Seguís desde lo último que se guardó." />
            <Button
              onClick={() => {
                descartar(borrador)
                onEmpezarDeNuevo?.()
              }}
            >
              Empezar de nuevo
            </Button>
          </div>
        ) : null}
        <div className="casos-form__cuerpo">
          <div className="casos-form__datos">
            <VehiculoFields opciones={opciones} />
            <CasoFields opciones={opciones} />
            <FormulariosFields opciones={opciones} />
            <PiezasPedidasFields />
            <RetiroFields opciones={opciones} />
          </div>
          {children === undefined ? null : <div className="casos-form__costado">{children}</div>}
        </div>
        <FormMessage message={form.formState.errors.root?.server?.message} />
        <div className="casos-form__acciones">
          <Button type="submit" className="button--primary" disabled={ocupado}>
            {ocupado ? 'Guardando…' : accion}
          </Button>
          {borrador === null ? null : <GuardadoSolo borrador={borrador} enabled={!ocupado} />}
        </div>
      </form>
    </FormProvider>
  )
}

/** El caso ya está guardado: si el borrador no se pudo borrar del servidor, no es un error de la persona. */
function descartar(borrador: DraftRef): void {
  discardDraft(borrador).catch((error: unknown) => {
    console.warn('No se pudo borrar el borrador del caso.', error)
  })
}
