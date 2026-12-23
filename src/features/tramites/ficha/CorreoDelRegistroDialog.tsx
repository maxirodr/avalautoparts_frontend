import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { guardarCorreoDelRegistro } from '../api/tramitesApi'
import { useCambiarTramite } from '../hooks/useTramites'

const correoSchema = z.object({
  correo: z.union([z.literal(''), z.email('Ese correo no es válido.').max(190)]),
})

interface CorreoDelRegistroDialogProps {
  uuid: string
  inicial: string
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

export function CorreoDelRegistroDialog(props: CorreoDelRegistroDialogProps) {
  const form = useZodForm(correoSchema, { defaultValues: { correo: props.inicial } })
  const { errors } = form.formState
  const guardar = useCambiarTramite((correo: string) =>
    guardarCorreoDelRegistro(props.uuid, correo),
  )
  const onSubmit = form.handleSubmit(({ correo }) => {
    guardar.mutate(correo, {
      onSuccess: ({ message }) => {
        props.onHecho(message)
      },
      onError: (error) => {
        showServerError(error, form.setError, ['correo'])
      },
    })
  })
  return (
    <Dialog
      title="Correo del registro"
      description="A esta casilla se manda el reiterativo de este trámite."
      onClose={props.onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Correo"
          type="email"
          autoComplete="off"
          error={errors.correo?.message}
          {...form.register('correo')}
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
