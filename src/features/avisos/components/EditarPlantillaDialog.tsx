import { useMutation, useQueryClient } from '@tanstack/react-query'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import {
  guardarPlantilla,
  plantillasQueryKey,
  textoDePlantillaSchema,
  type Plantilla,
  type TextoDePlantilla,
} from '../api/plantillasApi'

interface EditarPlantillaDialogProps {
  plantilla: Plantilla
  onClose: () => void
  onDone: (message: string) => void
}

export function EditarPlantillaDialog({ plantilla, onClose, onDone }: EditarPlantillaDialogProps) {
  const queryClient = useQueryClient()
  const { uuid, asunto, cuerpo, activo } = plantilla
  const form = useZodForm(textoDePlantillaSchema, { defaultValues: { asunto, cuerpo, activo } })
  const { errors } = form.formState
  const guardar = useMutation({
    mutationFn: (texto: TextoDePlantilla) => guardarPlantilla(uuid, texto),
    onSuccess: async ({ message }) => {
      onDone(message ?? 'Se guardó el texto del aviso.')
      await queryClient.invalidateQueries({ queryKey: plantillasQueryKey })
    },
    onError: (error) => {
      showServerError(error, form.setError, ['asunto', 'cuerpo', 'activo'])
    },
  })
  const onSubmit = form.handleSubmit((texto) => {
    guardar.mutate(texto)
  })

  return (
    <Dialog
      title={plantilla.nombre}
      description="Lo que va entre llaves se completa solo con los datos del caso: dejalo como está."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Asunto"
          autoComplete="off"
          error={errors.asunto?.message}
          {...form.register('asunto')}
        />
        <TextAreaField
          label="Texto"
          rows={8}
          error={errors.cuerpo?.message}
          {...form.register('cuerpo')}
        />
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('activo')} />
          Mandar este aviso
        </label>
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar el texto'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
