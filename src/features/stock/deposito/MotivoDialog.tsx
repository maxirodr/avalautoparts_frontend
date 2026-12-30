import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { FormDialog } from '@/shared/ui/FormDialog'
import { TextAreaField } from '@/shared/ui/TextAreaField'

const schema = z.object({
  motivo: z.string().trim().min(1, 'Contalo en pocas palabras.').max(200, 'Hasta 200 letras.'),
})

interface MotivoDialogProps {
  title: string
  label: string
  description: string
  enviar: (motivo: string) => Promise<{ message: string | null }>
  onListo: (mensaje: string | null) => void
  onClose: () => void
}

/** Lo que le pasó a la oblea, con su motivo obligatorio: queda en la historia de la pieza. */
export function MotivoDialog(props: MotivoDialogProps) {
  const { title, label, description, enviar, onListo, onClose } = props
  const form = useZodForm(schema, { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const guardar = useMutation({
    mutationFn: ({ motivo }: z.output<typeof schema>) => enviar(motivo),
    onSuccess: ({ message }) => {
      onListo(message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['motivo'])
    },
  })
  return (
    <FormDialog
      title={title}
      description={description}
      error={errors.root?.server?.message}
      pending={guardar.isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit((datos) => {
        guardar.mutate(datos)
      })}
    >
      <TextAreaField label={label} error={errors.motivo?.message} {...form.register('motivo')} />
    </FormDialog>
  )
}
