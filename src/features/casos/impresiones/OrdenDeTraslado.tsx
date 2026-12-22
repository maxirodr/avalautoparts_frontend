import { cuando } from '@/shared/format/cuando'
import { fecha } from '@/shared/format/fecha'
import type { FichaDelCaso } from '../api/fichaApi'
import type { Traslado } from '../api/trasladosApi'
import { Datos } from '../componentes/Datos'
import { rpDelCaso, vehiculoConAnio } from '../componentes/nombreDelVehiculo'

interface OrdenDeTrasladoProps {
  caso: FichaDelCaso
  traslado: Traslado
  nombreDelLugar: (uuid: string | null) => string
}

/** La orden que viaja con el vehículo y se firma al entregarlo y al recibirlo. */
export function OrdenDeTraslado({ caso, traslado, nombreDelLugar }: OrdenDeTrasladoProps) {
  const { vehiculo } = caso
  const tramos = traslado.tramos.filter(({ cancelado_at }) => cancelado_at === null)
  return (
    <>
      <header className="hoja__cabecera">
        <h1>AVAL · ORDEN DE TRASLADO {traslado.numero_orden}</h1>
        <span className="hoja__numero">RP {rpDelCaso(caso.rp)}</span>
      </header>
      <Datos
        items={[
          ['Vehículo', vehiculoConAnio(vehiculo)],
          ['Dominio', vehiculo?.dominio],
          ['Desde', nombreDelLugar(traslado.origen)],
          ['Hasta', nombreDelLugar(traslado.destino)],
          ['Fecha', fecha(traslado.emitida_at)],
          ['Comentario', traslado.comentario],
        ]}
      />
      <table>
        <thead>
          <tr>
            <th>Desde</th>
            <th>Hasta</th>
            <th>Lo lleva</th>
            <th>Salió</th>
          </tr>
        </thead>
        <tbody>
          {tramos.map((tramo) => (
            <tr key={tramo.uuid}>
              <td>{nombreDelLugar(tramo.origen)}</td>
              <td>{nombreDelLugar(tramo.destino)}</td>
              <td>
                {[tramo.grua_propia ? 'Grúa propia' : tramo.transporte?.razon_social, tramo.chofer]
                  .filter(Boolean)
                  .join(' · ')}
              </td>
              <td>{tramo.salida_at === null ? '' : cuando(tramo.salida_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="hoja__firmas">
        <span>Entrega</span>
        <span>Recibe</span>
      </div>
    </>
  )
}
