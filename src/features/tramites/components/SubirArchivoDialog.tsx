import { z } from 'zod'
import { archivoObligatorioSchema } from '@/shared/forms/archivoElegido'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'

const formSchema = z.object({ archivo: archivoObligatorioSchema })

interface SubirArchivoDialogProps {
  title: string
  description: string
  accept: string
  pending: boolean
  onSubir: (archivo: File, alFallar: (error: Error) => void) => void
  onClose: () => void
}

/** Elegir un archivo y mandarlo; el rechazo del servidor queda en la misma ventana. */
export function SubirArchivoDialog(props: SubirArchivoDialogProps) {
  const form = useZodForm(formSchema)
  const { errors } = form.formState
  const onSubmit = form.handleSubmit(({ archivo }) => {
    props.onSubir(archivo, (error) => {
      showServerError(error, form.setError, ['archivo'])
    })
  })

  return (
    <Dialog title={props.title} description={props.description} onClose={props.onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Archivo"
          type="file"
          accept={props.accept}
          error={errors.archivo?.message}
          {...form.register('archivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={props.pending}>
            {props.pending ? 'Subiendo…' : 'Subir'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
