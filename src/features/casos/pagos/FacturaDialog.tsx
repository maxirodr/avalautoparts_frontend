import { FormProvider, useWatch } from 'react-hook-form'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { guardarFactura, type Factura, type FacturaPedida } from '../api/pagosApi'
import { useCompaniasActivas } from '../useCasos'
import {
  facturaFormSchema,
  facturaPedida,
  TIPOS_DE_FACTURA,
  valoresDeFactura,
  type VehiculoDeFactura,
} from './facturaForm'
import { ACEPTA_COMPROBANTE } from './importe'
import { useGuardarPago } from './usePagos'
import { VehiculosDeFactura } from './VehiculosDeFactura'

interface FacturaDialogProps {
  /** `null`: una factura nueva. */
  factura: Factura | null
  /** Desde la ficha: el vehículo y su compañía ya vienen elegidos. */
  desde?: { compania: string; vehiculo: VehiculoDeFactura } | null
  onClose: () => void
  onDone: (mensaje: string) => void
}

const CAMPOS = [
  'compania',
  'emisor',
  'tipo_comprobante',
  'numero',
  'fecha',
  'importe_total',
  'imagen',
] as const

/** La factura del proveedor: puede cubrir varios vehículos. */
export function FacturaDialog({ factura, desde = null, onClose, onDone }: FacturaDialogProps) {
  const companias = useCompaniasActivas()
  const form = useZodForm(facturaFormSchema, { defaultValues: valoresDeFactura(factura, desde) })
  const { errors } = form.formState
  const sinCompania = useWatch({ control: form.control, name: 'compania' }) === ''
  const guardar = useGuardarPago((pedida: FacturaPedida) =>
    guardarFactura(factura?.uuid ?? null, pedida),
  )
  const onSubmit = form.handleSubmit((valores) => {
    guardar.mutate(facturaPedida(valores), {
      onSuccess: ({ message }) => {
        onDone(message ?? 'La factura quedó cargada.')
      },
      onError: (error) => {
        showServerError(error, form.setError, CAMPOS)
      },
    })
  })

  return (
    <Dialog
      title={factura === null ? 'Cargar la factura del proveedor' : 'Corregir la factura'}
      onClose={onClose}
    >
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <SelectField
            label="Compañía"
            placeholder="Otro proveedor"
            options={(companias.data ?? []).map(({ uuid, razon_social }) => ({
              value: uuid,
              label: razon_social,
            }))}
            error={errors.compania?.message ?? companias.error?.message}
            {...form.register('compania')}
          />
          {sinCompania ? (
            <TextField
              label="Quién la emitió"
              error={errors.emisor?.message}
              {...form.register('emisor')}
            />
          ) : null}
          <SelectField
            label="Tipo de comprobante"
            placeholder="Elegí el tipo"
            options={TIPOS_DE_FACTURA}
            error={errors.tipo_comprobante?.message}
            {...form.register('tipo_comprobante')}
          />
          <TextField label="Número" error={errors.numero?.message} {...form.register('numero')} />
          <TextField
            label="Fecha"
            type="date"
            error={errors.fecha?.message}
            {...form.register('fecha')}
          />
          <TextField
            label="Importe total"
            inputMode="decimal"
            error={errors.importe_total?.message}
            {...form.register('importe_total')}
          />
          <TextField
            label={
              factura === null || factura.url === null
                ? 'Imagen o PDF (opcional)'
                : 'Cambiar la imagen o el PDF (opcional)'
            }
            type="file"
            accept={ACEPTA_COMPROBANTE}
            error={errors.imagen?.message}
            {...form.register('imagen')}
          />
          <label className="checkbox-field">
            <input type="checkbox" {...form.register('sin_detalle')} />
            La factura dice «vehículos varios»
          </label>
          <VehiculosDeFactura />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Guardar la factura'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
