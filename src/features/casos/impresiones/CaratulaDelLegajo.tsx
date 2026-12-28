import { fecha } from '@/shared/format/fecha'
import type { FichaDelCaso } from '../api/fichaApi'
import { Datos } from '../componentes/Datos'
import { rpDelCaso, vehiculoConAnio } from '../componentes/nombreDelVehiculo'

/** La tapa de la carpeta del caso, para encontrarla de un vistazo. */
export function CaratulaDelLegajo({ caso }: { caso: FichaDelCaso }) {
  const { vehiculo } = caso
  return (
    <div className="hoja--grande">
      <p className="hoja__rp">RP {rpDelCaso(caso.rp)}</p>
      <Datos
        items={[
          ['Dominio', vehiculo?.dominio],
          ['Vehículo', vehiculoConAnio(vehiculo)],
          ['Tipo de caso', caso.tipo_caso?.etiqueta],
          ['Compañía', caso.compania?.razon_social],
          ['Número de siniestro', caso.numero_siniestro],
          ['Alta del caso', caso.fecha_alta === null ? null : fecha(caso.fecha_alta)],
        ]}
      />
    </div>
  )
}
