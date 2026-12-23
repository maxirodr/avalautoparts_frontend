import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { darPaso } from '../api/tramitesApi'
import { useCambiarTramite } from '../hooks/useTramites'

const finalizarSchema = z.object({ aprobado_el: z.string() })

interface FinalizarDialogProps {
  uuid: string
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

export function FinalizarDialog({ uuid, onClose, onHecho }: FinalizarDialogProps) {
  const form = useZodForm(finalizarSchema, { defaultValues: { aprobado_el: '' } })
  const { errors } = form.formState
  const finalizar = useCambiarTramite((aprobado_el: string) =>
    darPaso(uuid, 'finalizar', aprobado_el === '' ? {} : { aprobado_el }),
  )
  const onSubmit = form.handleSubmit(({ aprobado_el }) => {
    finalizar.mutate(aprobado_el, {
      onSuccess: ({ message }) => {
        onHecho(message)
      },
      onError: (error) => {
        showServerError(error, form.setError, ['aprobado_el'])
      },
    })
  })
  return (
    <Dialog
      title="Registrar la aprobación"
      description="El trámite queda finalizado y las piezas se habilitan solas. Con ver una oblea habilitada en la consulta del ente alcanza para todo el vehículo."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Qué día lo aprobaron"
          hint="Si lo dejás vacío queda con la fecha de hoy."
          type="date"
          error={errors.aprobado_el?.message}
          {...form.register('aprobado_el')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={finalizar.isPending}>
            Finalizar el trámite
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
