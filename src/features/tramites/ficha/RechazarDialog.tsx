import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { darPaso } from '../api/tramitesApi'
import { useCambiarTramite } from '../hooks/useTramites'

const rechazoSchema = z.object({
  motivo: z
    .string()
    .trim()
    .min(1, 'Escribí qué contestó el ente.')
    .max(500, 'Puede tener hasta 500 letras.'),
})

interface RechazarDialogProps {
  uuid: string
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

export function RechazarDialog({ uuid, onClose, onHecho }: RechazarDialogProps) {
  const form = useZodForm(rechazoSchema, { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const rechazar = useCambiarTramite((motivo: string) => darPaso(uuid, 'rechazar', { motivo }))
  const onSubmit = form.handleSubmit(({ motivo }) => {
    rechazar.mutate(motivo, {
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
      title="Registrar un rechazo del ente"
      description="El caso no se pierde: se vuelve a armar con lo que ya estaba cargado."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextAreaField
          label="Qué contestó el ente"
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={rechazar.isPending}>
            Registrar el rechazo
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
