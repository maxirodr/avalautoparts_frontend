import { pesos } from '@/shared/format/dinero'
import type { Batea } from '../api/trasladosApi'
import { Datos } from '../componentes/Datos'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'

interface ContenidoDelRemitoProps {
  batea: Batea
  nombreDelLugar: (uuid: string | null) => string
}

/** Lo que se pasa al talonario legal: las unidades, sus patentes y el costo de cada una. No es un remito. */
export function ContenidoDelRemito({ batea, nombreDelLugar }: ContenidoDelRemitoProps) {
  const { transporte, unidades, costo_total } = batea
  const conCosto = costo_total !== undefined
  return (
    <>
      <header className="hoja__cabecera">
        <h1>CONTENIDO PARA EL REMITO DEL TALONARIO</h1>
        <span className="hoja__numero">Batea {batea.numero}</span>
      </header>
      <Datos
        items={[
          ['Desde', nombreDelLugar(batea.origen)],
          ['Hasta', nombreDelLugar(batea.destino)],
          ['Transporte', transporte.razon_social],
          ['CUIT del transporte', transporte.cuit],
          ['Chofer', batea.chofer],
          ['Remito del talonario', batea.remito_talonario],
          ['COT', batea.cot],
        ]}
      />
      <table>
        <thead>
          <tr>
            <th>RP</th>
            <th>Vehículo y patente</th>
            <th>Motor</th>
            <th>Chasis</th>
            {conCosto ? <th>Costo</th> : null}
          </tr>
        </thead>
        <tbody>
          {unidades.map((unidad) => (
            <tr key={unidad.uuid}>
              <td>{unidad.rp}</td>
              <td>{vehiculoEnUnRenglon(unidad)}</td>
              <td>{unidad.numero_motor}</td>
              <td>{unidad.numero_chasis}</td>
              {conCosto ? <td>{unidad.costo == null ? '' : pesos(unidad.costo)}</td> : null}
            </tr>
          ))}
        </tbody>
      </table>
      {costo_total == null ? null : (
        <p>
          <strong>Costo del viaje: {pesos(costo_total)}</strong>
        </p>
      )}
    </>
  )
}
