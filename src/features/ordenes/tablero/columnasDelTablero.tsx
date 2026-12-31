import type { Column } from '@/shared/table/DataTable'
import type { Orden } from '../api/ordenesApi'
import { EstadoDeLaOrden } from './EstadoDeLaOrden'
import { dondeEsta, haceCuanto, nombreDeLaPieza, nombreDelVehiculo } from '../textos'

function quienLaTiene({ asignada_a, dirigida_a }: Orden): string {
  if (asignada_a !== null) return asignada_a.nombre
  return dirigida_a === null ? 'Sin tomar' : `Sin tomar · para ${dirigida_a.nombre}`
}

/** Las columnas del tablero (C.5). La de quién la pidió solo le sirve a quien ve las de todos. */
export function columnasDelTablero(veTodas: boolean): readonly Column<Orden>[] {
  const columnas: Column<Orden>[] = [
    {
      header: 'Vehículo',
      cell: ({ vehiculo, ubicacion }) => (
        <>
          {vehiculo === null || vehiculo.rp === null ? null : <strong>RP {vehiculo.rp}</strong>}{' '}
          {vehiculo === null ? null : <span>{nombreDelVehiculo(vehiculo)}</span>}
          <span className="ordenes-donde tablero__donde">{dondeEsta(vehiculo, ubicacion)}</span>
        </>
      ),
    },
    { header: 'Pieza pedida', cell: ({ pieza }) => nombreDeLaPieza(pieza) },
    { header: 'Equipo', cell: ({ area_etiqueta }) => area_etiqueta },
    { header: 'Estado', cell: (orden) => <EstadoDeLaOrden orden={orden} /> },
    { header: 'Quién la tiene', cell: quienLaTiene },
  ]
  if (veTodas) {
    columnas.push({ header: 'La pidió', cell: ({ vendedor }) => vendedor?.nombre ?? '—' })
  }
  columnas.push({ header: 'Pedida hace', cell: ({ pedida_at }) => haceCuanto(pedida_at) })
  return columnas
}
