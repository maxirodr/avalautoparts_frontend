import { RecepcionEnPasos } from '../components/RecepcionEnPasos'
import { useGuardarEsperados } from '../recepcion/useVehiculos'

/** La llegada del vehículo al predio, desde el celular y con guantes (C.3). */
export function RecepcionPage() {
  useGuardarEsperados()
  return <RecepcionEnPasos aCorregir={null} />
}
