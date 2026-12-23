import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { guardarFechaFin } from '../api/tramitesApi'
import { useCambiarTramite } from '../hooks/useTramites'

const fechaSchema = z.object({ fecha: z.string().min(1, 'Elegí la fecha.') })

interface FechaFinDialogProps {
  uuid: string
  inicial: string
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

/** Caso por caso, para cuando no se puede bajar el listado del día (§6.3): lleva la misma alarma. */
export function FechaFinDialog({ uuid, inicial, onClose, onHecho }: FechaFinDialogProps) {
  const form = useZodForm(fechaSchema, { defaultValues: { fecha: inicial } })
  const { errors } = form.formState
  const guardar = useCambiarTramite((fecha: string) => guardarFechaFin(uuid, fecha))
  const onSubmit = form.handleSubmit(({ fecha }) => {
    guardar.mutate(fecha, {
      onSuccess: ({ message }) => {
        onHecho(message)
      },
      onError: (error) => {
        showServerError(error, form.setError, ['fecha'])
      },
    })
  })
  return (
    <Dialog
      title="Fecha de fin de trámite"
      description="El día en que el registro concretó la baja. De ahí corren los 365 días."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Fecha"
          type="date"
          error={errors.fecha?.message}
          {...form.register('fecha')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            Guardar
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
