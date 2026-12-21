import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import type { CargaDeRecepcion } from '../recepcion/cargaDeRecepcion'
import { useRecepcion } from '../recepcion/useRecepcion'
import { PasoCierre } from './PasoCierre'
import { PasoVehiculo } from './PasoVehiculo'
import { Recibido } from './Recibido'
import './recepcion.css'

interface RecepcionEnPasosProps {
  aCorregir: CargaDeRecepcion | null
  /** Por qué la rechazó el servidor, tal cual. */
  motivo?: string | null
}

export function RecepcionEnPasos({ aCorregir, motivo = null }: RecepcionEnPasosProps) {
  const recepcion = useRecepcion(aCorregir)
  const { carga, cambiar, confirmar, recibida } = recepcion
  const empezada = carga.vehiculo !== null || carga.porIdentificar
  const empezarDeNuevo = () => {
    void recepcion.empezarDeNuevo()
  }

  if (recibida !== null) {
    return (
      <Screen title="Recepción">
        <Recibido carga={recibida} onOtro={aCorregir === null ? empezarDeNuevo : null} />
      </Screen>
    )
  }

  return (
    <Screen title="Recepción" lead={`Paso ${carga.paso} de 2`}>
      <div className="recepcion">
        <FormMessage message={motivo} />
        {carga.paso === 1 ? (
          <PasoVehiculo carga={carga} cambiar={cambiar} />
        ) : (
          <PasoCierre
            carga={carga}
            cambiar={cambiar}
            pendiente={confirmar.isPending}
            error={confirmar.error?.message}
            onConfirmar={() => {
              confirmar.mutate()
            }}
          />
        )}
        {empezada && aCorregir === null ? (
          <Button className="button--link button--block" onClick={empezarDeNuevo}>
            Dejar este vehículo y buscar otro
          </Button>
        ) : null}
      </div>
    </Screen>
  )
}
