import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { agregarGasto, type GastoPedido } from '../api/pagosApi'
import { archivoOpcionalSchema } from '../componentes/archivoElegido'
import { ACEPTA_COMPROBANTE, fechaObligatoria, importeObligatorio } from './importe'
import { useGuardarPago } from './usePagos'

const TIPOS = [
  { value: 'traslado', label: 'Traslado' },
  { value: 'tramite', label: 'Trámite' },
  { value: 'reparacion', label: 'Reparación' },
]
const gastoSchema = z.object({
  tipo: z.string().min(1, 'Elegí si es de traslado, trámite o reparación.'),
  concepto: z.string().trim().min(1, 'Escribí de qué es el gasto.').max(160),
  importe: importeObligatorio,
  fecha: fechaObligatoria,
  comprobante: archivoOpcionalSchema,
})

interface GastoDialogProps {
  caso: string
  onClose: () => void
  onDone: (mensaje: string) => void
}

export function GastoDialog({ caso, onClose, onDone }: GastoDialogProps) {
  const form = useZodForm(gastoSchema, {
    defaultValues: { tipo: '', concepto: '', importe: '', fecha: '' },
  })
  const { errors } = form.formState
  const agregar = useGuardarPago((gasto: GastoPedido) => agregarGasto(caso, gasto))
  const onSubmit = form.handleSubmit((gasto) => {
    agregar.mutate(gasto, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'El gasto quedó guardado.')
      },
      onError: (error) => {
        const campos = ['tipo', 'concepto', 'importe', 'fecha', 'comprobante'] as const
        showServerError(error, form.setError, campos)
      },
    })
  })

  return (
    <Dialog
      title="Registrar un gasto"
      description="Queda contra este vehículo. Lo que cuesta cada traslado se carga en su orden, no acá."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <SelectField
          label="Qué gasto es"
          placeholder="Elegí el gasto"
          options={TIPOS}
          error={errors.tipo?.message}
          {...form.register('tipo')}
        />
        <TextField
          label="Concepto"
          error={errors.concepto?.message}
          {...form.register('concepto')}
        />
        <TextField
          label="Importe"
          inputMode="decimal"
          error={errors.importe?.message}
          {...form.register('importe')}
        />
        <TextField
          label="Fecha"
          type="date"
          error={errors.fecha?.message}
          {...form.register('fecha')}
        />
        <TextField
          label="Comprobante (opcional)"
          type="file"
          accept={ACEPTA_COMPROBANTE}
          error={errors.comprobante?.message}
          {...form.register('comprobante')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={agregar.isPending}>
            {agregar.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
