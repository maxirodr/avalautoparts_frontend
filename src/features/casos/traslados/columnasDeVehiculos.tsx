import { cuando } from '@/shared/format/cuando'
import type { Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { VehiculoParado } from '../api/trasladosApi'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'
import { DondeEstaElVehiculo } from './DondeEstaElVehiculo'

/** Lo que Casos sabe de cada vehículo: qué es, dónde está y si se puede desarmar. */
export const COLUMNAS_DE_VEHICULOS: readonly Column<VehiculoParado>[] = [
  { header: 'RP', cell: ({ rp }) => <span className="casos-rp">{rp ?? 'Sin RP'}</span> },
  {
    header: 'Vehículo',
    cell: (vehiculo) => (
      <>
        {vehiculoEnUnRenglon(vehiculo)}
        {vehiculo.complicado ? <Chip tone="danger">Caso complicado</Chip> : null}
      </>
    ),
  },
  { header: 'Dónde está', cell: ({ posicion }) => <DondeEstaElVehiculo posicion={posicion} /> },
  {
    header: '¿Se puede desarmar?',
    cell: ({ apto, motivo_no_apto }) =>
      apto ? (
        <Chip tone="success">Apto</Chip>
      ) : (
        <>
          <Chip tone="danger">No apto</Chip> {motivo_no_apto}
        </>
      ),
  },
  {
    header: 'Desde',
    cell: ({ posicion }) =>
      posicion === null || posicion.desde === null ? '—' : cuando(posicion.desde),
  },
]
