import { z } from 'zod'
import { archivoOpcionalSchema } from '@/shared/forms/archivoElegido'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { NOMBRE_DEL_TIPO, registrarCompra, TIPOS_DE_OBLEA } from '../api/obleasApi'
import { useCambiarYRefrescar } from '../hooks/useTramites'

const compraSchema = z.object({
  tipo: z.string().min(1, 'Elegí el tipo.'),
  cantidad: z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,5}$/, 'Escribí cuántas compraron, solo con números.'),
  fecha: z.string().min(1, 'Elegí la fecha.'),
  observacion: z.string().trim().max(500, 'Puede tener hasta 500 letras.'),
  archivo: archivoOpcionalSchema,
})

interface CompraDialogProps {
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

/** Cuántas se compraron. Los números se cargan cuando llegan. */
export function CompraDialog({ onClose, onHecho }: CompraDialogProps) {
  const form = useZodForm(compraSchema, {
    defaultValues: { tipo: '', cantidad: '', fecha: '', observacion: '' },
  })
  const { errors } = form.formState
  const registrar = useCambiarYRefrescar(registrarCompra)
  const onSubmit = form.handleSubmit((compra) => {
    registrar.mutate(compra, {
      onSuccess: ({ message }) => {
        onHecho(message)
      },
      onError: (error) => {
        showServerError(error, form.setError, [
          'tipo',
          'cantidad',
          'fecha',
          'observacion',
          'archivo',
        ])
      },
    })
  })
  return (
    <Dialog
      title="Registrar una compra al ente"
      description="Los números de las obleas se cargan cuando llegan."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <SelectField
          label="Tipo de oblea"
          placeholder="Elegí el tipo"
          options={TIPOS_DE_OBLEA.map((value) => ({ value, label: NOMBRE_DEL_TIPO[value] }))}
          error={errors.tipo?.message}
          {...form.register('tipo')}
        />
        <TextField
          label="Cuántas"
          inputMode="numeric"
          autoComplete="off"
          error={errors.cantidad?.message}
          {...form.register('cantidad')}
        />
        <TextField
          label="Fecha de la compra"
          type="date"
          error={errors.fecha?.message}
          {...form.register('fecha')}
        />
        <TextField
          label="Aclaración (opcional)"
          error={errors.observacion?.message}
          {...form.register('observacion')}
        />
        <TextField
          label="Comprobante (opcional)"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          error={errors.archivo?.message}
          {...form.register('archivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={registrar.isPending}>
            {registrar.isPending ? 'Guardando…' : 'Registrar la compra'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
