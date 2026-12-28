import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { subirDocumento, type DocumentoNuevo, type FichaDelCaso } from '../api/fichaApi'
import { archivoElegidoSchema } from '../componentes/archivoElegido'
import { useCambiarParteDelCaso, useOpcionesDeCasos } from '../useCasos'

const documentoFormSchema = z.object({
  tipo: z.string().min(1, 'Elegí qué documento es.'),
  archivo: archivoElegidoSchema,
  observacion: z.string().trim().max(255, 'Puede tener hasta 255 letras.'),
})

interface SubirDocumentoDialogProps {
  caso: FichaDelCaso
  onClose: () => void
  onDone: (mensaje: string) => void
}

export function SubirDocumentoDialog({ caso, onClose, onDone }: SubirDocumentoDialogProps) {
  const opciones = useOpcionesDeCasos()
  const form = useZodForm(documentoFormSchema, { defaultValues: { tipo: '', observacion: '' } })
  const { errors } = form.formState
  const subir = useCambiarParteDelCaso(caso.uuid, (documento: DocumentoNuevo) =>
    subirDocumento(caso.uuid, documento),
  )
  const onSubmit = form.handleSubmit((documento) => {
    subir.mutate(documento, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'El documento quedó guardado.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['tipo', 'archivo', 'observacion'])
      },
    })
  })

  return (
    <Dialog
      title="Subir un documento"
      description="Un PDF, o una imagen JPG o PNG. Queda registrado quién lo subió y cuándo."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <SelectField
          label="Qué documento es"
          placeholder="Elegí el documento"
          options={(opciones.data?.tipos_documento ?? []).map(({ codigo, nombre }) => ({
            value: codigo,
            label: nombre,
          }))}
          error={errors.tipo?.message ?? opciones.error?.message}
          {...form.register('tipo')}
        />
        <TextField
          label="Archivo"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          error={errors.archivo?.message}
          {...form.register('archivo')}
        />
        <TextField
          label="Aclaración (opcional)"
          error={errors.observacion?.message}
          {...form.register('observacion')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={subir.isPending}>
            {subir.isPending ? 'Subiendo…' : 'Subir'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
