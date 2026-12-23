import type { Vehiculo } from '../api/predioApi'
import { nombreDelVehiculo } from '../recepcion/cargaDeRecepcion'
import { FotosDeLaRecepcion } from './FotosDeLaRecepcion'

/** Ya entró: no se recibe dos veces, pero se le pueden seguir sumando fotos (§6.2). */
export function VehiculoYaRecibido({ vehiculo }: { vehiculo: Vehiculo }) {
  const nombre = nombreDelVehiculo(vehiculo)
  return (
    <section className="recepcion__bloque">
      <p role="status">{`${nombre} ya está recibido. Está en ${vehiculo.ubicacion ?? ''}.`}</p>
      {vehiculo.recepcion_uuid === null ? null : (
        <FotosDeLaRecepcion recepcion={vehiculo.recepcion_uuid} nombre={nombre} yaRecibida />
      )}
    </section>
  )
}
