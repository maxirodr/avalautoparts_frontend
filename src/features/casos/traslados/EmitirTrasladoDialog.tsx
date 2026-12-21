import { FormProvider } from 'react-hook-form'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { emitirTraslado, type Posicion } from '../api/trasladosApi'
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

const ordenSchema = z
  .object({
    origen: z.string().min(1, 'Elegí de dónde sale.'),
    primera_parada: z.string(),
    destino: z.string().min(1, 'Elegí a dónde va.'),
    ...camposDelViaje,
  })
  .refine(conSuTransporte, FALTA_TRANSPORTE)
type Orden = z.infer<typeof ordenSchema>

interface EmitirTrasladoDialogProps {
  caso: string
  posicion: Posicion | null
  onClose: () => void
  onDone: (mensaje: string) => void
}

const CAMPOS = [
  'origen',
  'primera_parada',
  'destino',
  'transporte',
  'chofer',
  'costo',
  'comentario',
] as const

/** La orden de traslado: de dónde sale, a dónde va y, si no va directo, dónde para primero. */
export function EmitirTrasladoDialog(props: EmitirTrasladoDialogProps) {
  const { caso, posicion, onClose, onDone } = props
  const form = useZodForm(ordenSchema, {
    defaultValues: {
      origen: posicion?.ubicacion ?? '',
      primera_parada: '',
      destino: '',
      ...valoresDelViaje(null),
    },
  })
  const { errors } = form.formState
  const emitir = useMover(({ origen, destino, primera_parada, ...viaje }: Orden) =>
    emitirTraslado(caso, {
      ...viajePedido(viaje),
      origen,
      destino,
      primera_parada: primera_parada === '' ? null : primera_parada,
    }),
  )
  const onSubmit = form.handleSubmit((orden) => {
    emitir.mutate(orden, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'La orden de traslado quedó emitida.')
      },
      onError: (error) => {
        showServerError(error, form.setError, CAMPOS)
      },
    })
  })

  return (
    <Dialog
      title="Orden de traslado"
      description="Si pasa por otro lugar antes de llegar, elegí la primera parada: los demás tramos se suman después."
      onClose={onClose}
    >
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <LugarField label="Desde" error={errors.origen?.message} {...form.register('origen')} />
          <LugarField label="Hasta" error={errors.destino?.message} {...form.register('destino')} />
          <LugarField
            label="Primera parada (opcional)"
            placeholder="Va directo"
            error={errors.primera_parada?.message}
            {...form.register('primera_parada')}
          />
          <ViajeFields />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={emitir.isPending}>
              {emitir.isPending ? 'Guardando…' : 'Emitir la orden'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
