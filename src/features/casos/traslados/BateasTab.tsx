import { useState } from 'react'
import { Link } from 'react-router'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Batea } from '../api/trasladosApi'
import { rutaDeBatea } from '../rutasDeCasos'
import { EstadoDeLaBatea } from './EstadoDeLaBatea'
import { useBateas, useNombreDelLugar } from './useTraslados'

export function BateasTab() {
  const [todas, setTodas] = useState(false)
  const [pagina, setPagina] = useState(1)
  const nombre = useNombreDelLugar()
  const bateas = useBateas(todas, pagina)

  if (bateas.isPending) return <LoadingState label="Cargando las bateas…" />
  if (bateas.isError) {
    return <QueryProblem error={bateas.error} onRetry={() => void bateas.refetch()} />
  }
  const { items, lastPage } = bateas.data
  const columnas: readonly Column<Batea>[] = [
    {
      header: 'Batea',
      cell: ({ uuid, numero }) => (
        <Link className="data-table__link" to={rutaDeBatea(uuid)}>
          Batea {numero}
        </Link>
      ),
    },
    {
      header: 'Recorrido',
      cell: ({ origen, destino }) => `${nombre(origen)} → ${nombre(destino)}`,
    },
    { header: 'Transporte', cell: ({ transporte }) => transporte.razon_social },
    { header: 'Vehículos', cell: ({ unidades }) => unidades.length },
    { header: 'Se armó', cell: ({ armada_at }) => fecha(armada_at) },
    { header: 'Estado', cell: ({ estado }) => <EstadoDeLaBatea estado={estado} /> },
    { header: 'Responsable', cell: ({ responsable }) => responsable ?? '—' },
  ]

  return (
    <>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={todas}
          onChange={(event) => {
            setTodas(event.target.checked)
            setPagina(1)
          }}
        />
        Mostrar también las terminadas y las canceladas
      </label>
      {items.length === 0 ? (
        <EmptyState
          title="No hay bateas en curso"
          description="Se arman eligiendo los vehículos en «Dónde está cada uno»."
        />
      ) : (
        <DataTable label="Bateas" columns={columnas} rows={items} rowKey={({ uuid }) => uuid} />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </>
  )
}
