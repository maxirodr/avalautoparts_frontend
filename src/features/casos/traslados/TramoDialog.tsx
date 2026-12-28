import { FormProvider } from 'react-hook-form'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { agregarTramo, corregirTramo, type Tramo } from '../api/trasladosApi'
import { LugarField } from './LugarField'
import { useMover } from './useTraslados'
import {
  camposDelViaje,
  conSuTransporte,
  FALTA_TRANSPORTE,
  valoresDelViaje,
  viajePedido,
} from './viaje'
import { ViajeFields } from './ViajeFields'

const tramoSchema = z
  .object({ destino: z.string().min(1, 'Elegí a dónde va.'), ...camposDelViaje })
  .refine(conSuTransporte, FALTA_TRANSPORTE)
type TramoDelForm = z.infer<typeof tramoSchema>

interface TramoDialogProps {
  traslado: { uuid: string; destino: string }
  /** `null`: un tramo nuevo, desde donde está parado. Si no, se corrige quién lo lleva y el costo. */
  tramo: Tramo | null
  onClose: () => void
  onDone: (mensaje: string) => void
}

export function TramoDialog({ traslado, tramo, onClose, onDone }: TramoDialogProps) {
  const form = useZodForm(tramoSchema, {
    defaultValues: { destino: tramo?.destino ?? traslado.destino, ...valoresDelViaje(tramo) },
  })
  const { errors } = form.formState
  const guardar = useMover(({ destino, ...viaje }: TramoDelForm) =>
    tramo === null
      ? agregarTramo(traslado.uuid, { ...viajePedido(viaje), destino })
      : corregirTramo(tramo.uuid, viajePedido(viaje)),
  )
  const onSubmit = form.handleSubmit((valores) => {
    guardar.mutate(valores, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'El tramo quedó guardado.')
      },
      onError: (error) => {
        const campos = ['destino', 'transporte', 'chofer', 'costo', 'comentario'] as const
        showServerError(error, form.setError, campos)
      },
    })
  })

  return (
    <Dialog title={tramo === null ? 'Sumar un tramo' : 'Corregir el tramo'} onClose={onClose}>
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          {tramo === null ? (
            <LugarField
              label="Hasta"
              error={errors.destino?.message}
              {...form.register('destino')}
            />
          ) : null}
          <ViajeFields />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
