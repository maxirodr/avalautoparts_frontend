import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { registrarPerdida, type Oblea } from '../api/obleasApi'
import { useCambiarYRefrescar } from '../hooks/useTramites'

const perdidaSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(1, 'Contanos qué pasó con la oblea.')
    .max(255, 'Puede tener hasta 255 letras.'),
})

interface PerdidaDialogProps {
  oblea: Oblea
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

export function PerdidaDialog({ oblea, onClose, onHecho }: PerdidaDialogProps) {
  const form = useZodForm(perdidaSchema, { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const registrar = useCambiarYRefrescar((motivo: string) => registrarPerdida(oblea.uuid, motivo))
  const onSubmit = form.handleSubmit(({ motivo }) => {
    registrar.mutate(motivo, {
      onSuccess: ({ message }) => {
        onHecho(message)
      },
      onError: (error) => {
        showServerError(error, form.setError, ['motivo'])
      },
    })
  })
  return (
    <Dialog
      title={`Oblea ${oblea.numero} perdida o dañada`}
      description={
        oblea.pieza === null
          ? 'Sale del stock y queda registrada para la denuncia al ente.'
          : `La pieza (${oblea.pieza}) queda solo para venta directa: no va a estantería.`
      }
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField label="Qué pasó" error={errors.motivo?.message} {...form.register('motivo')} />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--danger" disabled={registrar.isPending}>
            Registrar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
