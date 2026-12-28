import { useState } from 'react'
import { z } from 'zod'
import { centavosDe, importeEditable } from '@/shared/format/dinero'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { confirmarOrden, type Factura, type OrdenPedida } from '../api/pagosApi'
import { archivoOpcionalSchema } from '../componentes/archivoElegido'
import { ACEPTA_COMPROBANTE, fechaObligatoria } from './importe'
import { nombreDeFactura } from './facturaForm'
import { useGuardarPago } from './usePagos'

const importe = z.string().refine((texto) => (centavosDe(texto) ?? 0) > 0, {
  error: 'Escribí el importe así: 320.000,50',
})
const ordenSchema = z.object({
  importes: z.array(z.object({ factura: z.string(), importe })),
  fecha: fechaObligatoria,
  medio: z.string().trim().min(1, 'Indicá el medio de pago.').max(20),
  comprobante: archivoOpcionalSchema,
})

interface OrdenDePagoDialogProps {
  facturas: readonly Factura[]
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Una orden paga varias facturas del mismo proveedor; de cada una, todo lo que falta o una parte. */
export function OrdenDePagoDialog({ facturas, onClose, onDone }: OrdenDePagoDialogProps) {
  // Nace al abrir la ventana: confirmar dos veces no paga dos veces.
  const [uuid] = useState(() => crypto.randomUUID())
  const form = useZodForm(ordenSchema, {
    defaultValues: {
      importes: facturas.map((factura) => ({
        factura: factura.uuid,
        importe: importeEditable(factura.saldo),
      })),
      fecha: '',
      medio: '',
    },
  })
  const { errors } = form.formState
  const confirmar = useGuardarPago((orden: OrdenPedida) => confirmarOrden(orden))
  const onSubmit = form.handleSubmit(({ importes, ...orden }) => {
    const pedida = {
      ...orden,
      uuid,
      facturas: importes.map((fila) => ({
        factura: fila.factura,
        importe: centavosDe(fila.importe),
      })),
    }
    confirmar.mutate(pedida, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'La orden de pago quedó confirmada.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['fecha', 'medio', 'comprobante'])
      },
    })
  })

  return (
    <Dialog
      title="Orden de pago"
      description={`A ${facturas[0]?.emisor ?? 'un proveedor'}. Al confirmarla, las facturas y sus vehículos quedan pagados por lo que se paga acá.`}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        {facturas.map(({ uuid: factura, tipo_comprobante, numero }, i) => (
          <TextField
            key={factura}
            label={`Se paga de ${nombreDeFactura(tipo_comprobante, numero)}`}
            inputMode="decimal"
            error={errors.importes?.[i]?.importe?.message}
            {...form.register(`importes.${i}.importe`)}
          />
        ))}
        <TextField
          label="Fecha del pago"
          type="date"
          error={errors.fecha?.message}
          {...form.register('fecha')}
        />
        <TextField
          label="Medio de pago"
          placeholder="Transferencia"
          maxLength={20}
          error={errors.medio?.message}
          {...form.register('medio')}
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
          <Button type="submit" className="button--primary" disabled={confirmar.isPending}>
            {confirmar.isPending ? 'Confirmando…' : 'Confirmar el pago'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
