import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { etiquetasKey, guardarEtiqueta, type EtiquetaDeEstado } from './etiquetasApi'

const esquema = z.object({
  etiqueta: z
    .string()
    .trim()
    .min(1, 'Escribí la palabra que se va a ver.')
    .max(60, 'Usá hasta 60 letras.'),
})

interface CambiarPalabraDialogProps {
  palabra: EtiquetaDeEstado
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Cambia solo la palabra que se ve: el estado y lo que hace el sistema con él siguen igual. */
export function CambiarPalabraDialog({ palabra, onClose, onDone }: CambiarPalabraDialogProps) {
  const queryClient = useQueryClient()
  const form = useZodForm(esquema, { defaultValues: { etiqueta: palabra.etiqueta } })
  const guardar = useMutation({
    mutationFn: guardarEtiqueta,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: etiquetasKey }),
  })
  const onSubmit = form.handleSubmit(({ etiqueta }) => {
    guardar.mutate(
      { ...palabra, etiqueta },
      {
        onSuccess: ({ message }) => {
          onDone(message ?? 'Se guardó la palabra.')
        },
        onError: (error) => {
          showServerError(error, form.setError, ['etiqueta'])
        },
      },
    )
  })

  return (
    <Dialog
      title="Cambiar la palabra"
      description={`${palabra.circuito} · ${palabra.estado ?? palabra.etiqueta}`}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Palabra que se ve"
          error={form.formState.errors.etiqueta?.message}
          {...form.register('etiqueta')}
        />
        <FormMessage message={form.formState.errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar la palabra'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
