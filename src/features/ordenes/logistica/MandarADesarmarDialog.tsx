import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { mandarADesarmar, type UnidadEnLogistica } from '../api/logisticaApi'

/** El mismo tope que el servidor. */
const NOTA_MAXIMA = 500

const esquema = z.object({
  nota: z
    .string()
    .trim()
    .max(NOTA_MAXIMA, `Hasta ${String(NOTA_MAXIMA)} letras.`),
})

interface MandarADesarmarDialogProps {
  caso: string
  /** «RP 99001» o «Chasis del RP 99001». */
  nombre: string
  unidad: UnidadEnLogistica
  onMandado: (mensaje: string | null) => void
  onClose: () => void
}

/** Manda el vehículo al desarme de interior. Si hace falta la grúa, el pedido sale solo: lo decide el servidor. */
export function MandarADesarmarDialog(props: MandarADesarmarDialogProps) {
  const { caso, nombre, unidad, onMandado, onClose } = props
  const form = useZodForm(esquema, { defaultValues: { nota: '' } })
  const { errors } = form.formState
  const mandar = useMutation({
    mutationFn: ({ nota }: z.output<typeof esquema>) =>
      mandarADesarmar(caso, {
        estructura: unidad.estructura_uuid,
        nota: nota === '' ? null : nota,
      }),
    onSuccess: ({ message }) => {
      onMandado(message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['nota'])
    },
  })
  return (
    <Dialog
      title={`Mandar al desarme de interior: ${nombre}`}
      description={`Está en ${unidad.donde_esta ?? 'ningún lugar cargado'}. Si ahí no se hace el desarme de interior, sale solo el pedido a las grúas para llevarlo.`}
      onClose={onClose}
    >
      <form
        className="dialog__form"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit((datos) => {
            mandar.mutate(datos)
          })(event)
        }}
      >
        <TextAreaField
          label="Nota para quien lo recibe (opcional)"
          rows={2}
          error={errors.nota?.message}
          {...form.register('nota')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={mandar.isPending}>
            {mandar.isPending ? 'Mandándolo…' : 'Mandarlo al desarme de interior'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
