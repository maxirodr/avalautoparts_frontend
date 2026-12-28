import { FormProvider } from 'react-hook-form'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { armarBatea, type VehiculoParado } from '../api/trasladosApi'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'
import { LugarField } from './LugarField'
import { useMover } from './useTraslados'
import { camposDelViaje, FALTA_TRANSPORTE, valoresDelViaje, viajePedido } from './viaje'
import { ViajeFields } from './ViajeFields'

const bateaSchema = z
  .object({
    origen: z.string().min(1, 'Elegí de dónde sale.'),
    destino: z.string().min(1, 'Elegí a dónde va.'),
    ...camposDelViaje,
  })
  .refine(({ transporte }) => transporte !== '', FALTA_TRANSPORTE)
type BateaDelForm = z.infer<typeof bateaSchema>

interface ArmarBateaDialogProps {
  vehiculos: readonly VehiculoParado[]
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Si todos están parados en el mismo lugar, de ahí sale. */
function origenComun(vehiculos: readonly VehiculoParado[]): string {
  const lugares = new Set(vehiculos.map(({ posicion }) => posicion?.ubicacion ?? ''))
  const [unico = ''] = lugares
  return lugares.size === 1 ? unico : ''
}

/** Varios vehículos en un solo viaje: el costo se reparte en partes iguales. */
export function ArmarBateaDialog({ vehiculos, onClose, onDone }: ArmarBateaDialogProps) {
  const form = useZodForm(bateaSchema, {
    defaultValues: { origen: origenComun(vehiculos), destino: '', ...valoresDelViaje(null) },
  })
  const { errors } = form.formState
  const armar = useMover(({ origen, destino, ...viaje }: BateaDelForm) =>
    armarBatea({
      ...viajePedido(viaje),
      origen,
      destino,
      casos: vehiculos.map(({ uuid }) => uuid),
    }),
  )
  const onSubmit = form.handleSubmit((batea) => {
    armar.mutate(batea, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'La batea quedó armada.')
      },
      onError: (error) => {
        const campos = ['origen', 'destino', 'transporte', 'chofer', 'costo', 'comentario'] as const
        showServerError(error, form.setError, campos)
      },
    })
  })

  return (
    <Dialog
      title="Armar una batea"
      description="El costo del viaje se reparte en partes iguales entre los vehículos."
      onClose={onClose}
    >
      <ul>
        {vehiculos.map((vehiculo) => (
          <li key={vehiculo.uuid}>
            {vehiculo.rp === null ? '' : `RP ${vehiculo.rp} · `}
            {vehiculoEnUnRenglon(vehiculo)}
          </li>
        ))}
      </ul>
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <LugarField label="Desde" error={errors.origen?.message} {...form.register('origen')} />
          <LugarField label="Hasta" error={errors.destino?.message} {...form.register('destino')} />
          <ViajeFields siempreConTransporte />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={armar.isPending}>
              {armar.isPending ? 'Guardando…' : 'Armar la batea'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
