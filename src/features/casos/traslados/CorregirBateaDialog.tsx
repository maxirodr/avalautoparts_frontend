import { FormProvider } from 'react-hook-form'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { corregirBatea, type Batea } from '../api/trasladosApi'
import { useMover } from './useTraslados'
import { camposDelViaje, FALTA_TRANSPORTE, valoresDelViaje, viajePedido } from './viaje'
import { ViajeFields } from './ViajeFields'

const correccionSchema = z
  .object({
    remito_talonario: z.string().trim().max(30, 'Puede tener hasta 30 letras.'),
    cot: z.string().trim().max(40, 'Puede tener hasta 40 letras.'),
    ...camposDelViaje,
  })
  .refine(({ transporte }) => transporte !== '', FALTA_TRANSPORTE)
type Correccion = z.infer<typeof correccionSchema>

interface CorregirBateaDialogProps {
  batea: Batea
  onClose: () => void
  onDone: (mensaje: string) => void
}

const CAMPOS = ['remito_talonario', 'cot', 'transporte', 'chofer', 'costo', 'comentario'] as const

export function CorregirBateaDialog({ batea, onClose, onDone }: CorregirBateaDialogProps) {
  const form = useZodForm(correccionSchema, {
    defaultValues: {
      remito_talonario: batea.remito_talonario ?? '',
      cot: batea.cot ?? '',
      ...valoresDelViaje({
        ...batea,
        grua_propia: batea.transporte.propio,
        costo: batea.costo_total,
      }),
    },
  })
  const { errors } = form.formState
  const corregir = useMover(({ remito_talonario, cot, ...viaje }: Correccion) =>
    corregirBatea(batea.uuid, {
      ...viajePedido(viaje),
      remito_talonario: remito_talonario === '' ? null : remito_talonario,
      cot: cot === '' ? null : cot,
    }),
  )
  const onSubmit = form.handleSubmit((valores) => {
    corregir.mutate(valores, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'La batea quedó corregida.')
      },
      onError: (error) => {
        showServerError(error, form.setError, CAMPOS)
      },
    })
  })

  return (
    <Dialog
      title={`Corregir la batea ${batea.numero}`}
      description="Si cambia el costo, se vuelve a repartir en partes iguales."
      onClose={onClose}
    >
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <TextField
            label="Número de remito del talonario"
            error={errors.remito_talonario?.message}
            {...form.register('remito_talonario')}
          />
          <TextField label="COT" error={errors.cot?.message} {...form.register('cot')} />
          <ViajeFields siempreConTransporte />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={corregir.isPending}>
              {corregir.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
