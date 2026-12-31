import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import {
  CLAVE_MAS_DESARMADOS,
  fetchMasDesarmados,
  type VehiculoDesarmado,
} from '../api/desarmadosApi'
import { nombreDelVehiculo } from '../textos'
import '../ordenes.css'

const COLUMNAS: readonly Column<VehiculoDesarmado>[] = [
  {
    header: 'Vehículo',
    cell: ({ vehiculo }) => (
      <>
        <strong className="ordenes-rp ordenes-rp--chico">
          {vehiculo.rp === null ? 'Sin RP' : `RP ${vehiculo.rp}`}
        </strong>{' '}
        {nombreDelVehiculo(vehiculo)}
      </>
    ),
  },
  {
    header: 'Dónde está',
    cell: ({ vehiculo }) => vehiculo.donde_esta ?? vehiculo.ubicacion ?? 'Sin ubicar',
  },
  { header: 'Desarmado', cell: ({ porcentaje_desarmado }) => `${porcentaje_desarmado} %` },
  { header: 'Piezas puestas', cell: ({ piezas }) => `${piezas.puestas} de ${piezas.total}` },
  { header: 'Desarmadas', cell: ({ piezas }) => piezas.desarmadas },
  { header: 'En depósito', cell: ({ piezas }) => piezas.en_deposito },
  { header: 'Entregadas', cell: ({ piezas }) => piezas.entregadas },
  { header: 'Dadas de baja', cell: ({ piezas }) => piezas.dadas_de_baja },
  { header: 'Órdenes abiertas', cell: ({ ordenes_abiertas }) => ordenes_abiertas },
]

/** Los vehículos más desarmados (§6.5), de más a menos: solo para mirar, lo que se hace con ellos se decide aparte. */
export function MasDesarmadosPage() {
  const [pagina, setPagina] = useState(1)
  const lista = useQuery({
    queryKey: [...CLAVE_MAS_DESARMADOS, pagina],
    queryFn: () => fetchMasDesarmados(pagina),
    placeholderData: keepPreviousData,
  })
  return (
    <Screen
      title="Los más desarmados"
      lead="Los vehículos a los que más piezas les sacaron, del más desarmado al menos. Es una lista para mirar."
    >
      {lista.isPending ? <LoadingState /> : null}
      {lista.isError ? (
        <QueryProblem error={lista.error} onRetry={() => void lista.refetch()} />
      ) : null}
      {lista.data?.items.length === 0 ? (
        <EmptyState
          title="Todavía no hay vehículos desarmados"
          description="Aparecen acá a medida que se les sacan piezas."
        />
      ) : null}
      {lista.data === undefined || lista.data.items.length === 0 ? null : (
        <DataTable
          label="Los más desarmados"
          columns={COLUMNAS}
          rows={lista.data.items}
          rowKey={({ vehiculo }) => vehiculo.caso_uuid}
        />
      )}
      <Pagination page={pagina} lastPage={lista.data?.lastPage ?? 1} onChange={setPagina} />
    </Screen>
  )
}
