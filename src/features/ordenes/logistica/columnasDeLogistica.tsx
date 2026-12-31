import type { ReactNode } from 'react'
import type { Column } from '@/shared/table/DataTable'
import type { VehiculoEnLogistica } from '../api/logisticaApi'
import { CuantoLeQueda } from './CuantoLeQueda'
import { DecidirSobreElVehiculo } from './DecidirSobreElVehiculo'
import { MovimientosDelVehiculo } from './MovimientosDelVehiculo'
import type { LogisticaDeOrdenes } from './useLogisticaDeOrdenes'

interface Opciones {
  logistica: LogisticaDeOrdenes
  /** La persona puede mandar a desarmar o a compactar. */
  decide: boolean
  onAviso: (mensaje: string | null) => void
}

/**
 * Lo que la pantalla de logística suma a cada vehículo (§6.1): cuánto le queda por desarmar, sus pedidos a las
 * grúas y las dos decisiones. Sin el permiso de verlo no suma nada; si no cargó, la celda lo dice.
 */
export function columnasDeLogistica<TFila extends { uuid: string }>(
  opciones: Opciones,
): readonly Column<TFila>[] {
  const { logistica, decide, onAviso } = opciones
  if (!logistica.disponible) return []
  const celda = (caso: string, mostrar: (vehiculo: VehiculoEnLogistica) => ReactNode) => {
    const vehiculo = logistica.de(caso)
    if (vehiculo !== undefined) return mostrar(vehiculo)
    return logistica.cargando ? 'Cargando…' : '—'
  }
  const columnas: Column<TFila>[] = [
    {
      header: 'Le queda por desarmar',
      cell: ({ uuid }) => celda(uuid, (vehiculo) => <CuantoLeQueda vehiculo={vehiculo} />),
    },
    {
      header: 'Pedidos a las grúas',
      cell: ({ uuid }) => celda(uuid, (vehiculo) => <MovimientosDelVehiculo vehiculo={vehiculo} />),
    },
  ]
  if (decide) {
    columnas.push({
      header: 'Decidir',
      cell: ({ uuid }) =>
        celda(uuid, (vehiculo) => <DecidirSobreElVehiculo vehiculo={vehiculo} onAviso={onAviso} />),
    })
  }
  return columnas
}
