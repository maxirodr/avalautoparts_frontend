import { FormProvider, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { centavosDe, importeEditable } from '@/shared/format/dinero'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { guardarCosto, type CostoPedido, type Plata } from '../api/pagosApi'
import { deOpciones } from '../componentes/opcionesDeLista'
import { importeOpcional } from '../traslados/viaje'
import { useOpcionesDeCasos } from '../useCasos'
import { useGuardarPago } from './usePagos'

/** «1450,50»: hasta cuatro decimales, como los publica el banco. */
const VALOR_DEL_DOLAR = /^\d+([.,]\d{1,4})?$/
const valorDelDolar = z.string().trim().regex(VALOR_DEL_DOLAR, 'Escribí el valor así: 1450,50')

const costoSchema = z
  .object({
    moneda: z.enum(['pesos', 'dolares']),
    importe: importeOpcional,
    estado_pago: z.string().min(1, 'Elegí el estado de pago.'),
    fecha_pago: z.string(),
    a_mano: z.boolean(),
    compra: z.string().trim(),
    venta: z.string().trim(),
  })
  .superRefine((costo, contexto) => {
    if (costo.moneda !== 'dolares' || !costo.a_mano) return
    for (const campo of ['compra', 'venta'] as const) {
      const leido = valorDelDolar.safeParse(costo[campo])
      if (!leido.success) {
        const message = leido.error.issues[0]?.message ?? ''
        contexto.addIssue({ code: 'custom', path: [campo], message })
      }
    }
    if (costo.fecha_pago === '') {
      const message = 'Cargá la fecha del pago para la cotización.'
      contexto.addIssue({ code: 'custom', path: ['fecha_pago'], message })
    }
  })
type CostoDelForm = z.infer<typeof costoSchema>

const conPunto = (valor: string) => valor.replace(',', '.')
function pedido(costo: CostoDelForm): CostoPedido {
  const enDolares = costo.moneda === 'dolares'
  const importe = centavosDe(costo.importe)
  return {
    costo: enDolares ? null : importe,
    costo_usd: enDolares ? importe : null,
    estado_pago: costo.estado_pago,
    fecha_pago: costo.fecha_pago === '' ? null : costo.fecha_pago,
    cotizacion_manual:
      enDolares && costo.a_mano
        ? { compra: conPunto(costo.compra), venta: conPunto(costo.venta) }
        : null,
  }
}

interface CostoDialogProps {
  caso: string
  plata: Plata
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** El costo de la unidad, en pesos o en dólares con la cotización del día del pago. */
export function CostoDialog({ caso, plata, onClose, onDone }: CostoDialogProps) {
  const opciones = useOpcionesDeCasos()
  const form = useZodForm(costoSchema, {
    defaultValues: {
      moneda: plata.costo_usd === null ? 'pesos' : 'dolares',
      importe: importeEditable(plata.costo_usd ?? plata.costo),
      estado_pago: plata.estado_pago.valor,
      fecha_pago: plata.fecha_pago ?? '',
      a_mano: false,
      compra: '',
      venta: '',
    },
  })
  const { errors } = form.formState
  const enDolares = useWatch({ control: form.control, name: 'moneda' }) === 'dolares'
  const aMano = useWatch({ control: form.control, name: 'a_mano' })
  const guardar = useGuardarPago((costo: CostoPedido) => guardarCosto(caso, costo))
  const onSubmit = form.handleSubmit((costo) => {
    guardar.mutate(pedido(costo), {
      onSuccess: ({ message }) => {
        onDone(message ?? 'El costo quedó guardado.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['estado_pago', 'fecha_pago'])
      },
    })
  })

  return (
    <Dialog title="Costo de la unidad" onClose={onClose}>
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <SelectField
            label="Se pagó en"
            options={[
              { value: 'pesos', label: 'Pesos' },
              { value: 'dolares', label: 'Dólares' },
            ]}
            {...form.register('moneda')}
          />
          <TextField
            label={enDolares ? 'Costo en dólares' : 'Costo en pesos'}
            inputMode="decimal"
            hint={
              enDolares ? 'El costo en pesos lo calcula el sistema con la cotización.' : undefined
            }
            error={errors.importe?.message}
            {...form.register('importe')}
          />
          <SelectField
            label="Estado de pago"
            placeholder="Elegí el estado"
            options={deOpciones(opciones.data?.estados_pago)}
            error={errors.estado_pago?.message ?? opciones.error?.message}
            {...form.register('estado_pago')}
          />
          <TextField
            label="Fecha del pago"
            type="date"
            error={errors.fecha_pago?.message}
            {...form.register('fecha_pago')}
          />
          {enDolares ? (
            <label className="checkbox-field">
              <input type="checkbox" {...form.register('a_mano')} />
              Cargar la cotización a mano
            </label>
          ) : null}
          {enDolares && aMano ? (
            <>
              <TextField
                label="Dólar, compra"
                inputMode="decimal"
                error={errors.compra?.message}
                {...form.register('compra')}
              />
              <TextField
                label="Dólar, venta"
                inputMode="decimal"
                hint="Vale para todos los vehículos pagados ese día."
                error={errors.venta?.message}
                {...form.register('venta')}
              />
            </>
          ) : null}
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
