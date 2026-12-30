import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { FILTROS_DE_FILAS, type FilaDeLaCorrida, type FiltroDeFilas } from '../api/corridasApi'
import { useFilas } from '../hooks/useImportacion'
import { estadoDeLaFila, NOMBRE_DEL_FILTRO } from '../textos'

const datosDeLaFila = ({ celdas }: FilaDeLaCorrida): string =>
  Object.entries(celdas)
    .filter(([, valor]) => valor !== null && valor !== '')
    .map(([encabezado, valor]) => `${encabezado}: ${String(valor)}`)
    .join(' · ')

const COLUMNAS: readonly Column<FilaDeLaCorrida>[] = [
  { header: 'Fila', cell: ({ numero }) => numero },
  { header: 'Estado', cell: ({ estado }) => estadoDeLaFila(estado) },
  {
    header: 'Datos',
    cell: (fila) => <p className="importacion-celdas">{datosDeLaFila(fila)}</p>,
  },
  {
    header: 'Qué pasó',
    cell: ({ errores, avisos }) =>
      errores.length === 0 && avisos.length === 0 ? (
        'Sin observaciones'
      ) : (
        <ul className="importacion-motivos">
          {[...errores, ...avisos].map(({ codigo, detalle }, indice) => (
            <li key={`${codigo}-${indice}`}>{detalle}</li>
          ))}
        </ul>
      ),
  },
]

/** Las filas de la planilla, una por una, con lo que pasó con cada una. */
export function FilasDeLaCorrida({ uuid }: { uuid: string }) {
  const [estado, setEstado] = useState<FiltroDeFilas | null>(null)
  const [page, setPage] = useState(1)
  const filas = useFilas(uuid, estado, page)
  const elegir = (nuevo: FiltroDeFilas | null) => {
    setEstado(nuevo)
    setPage(1)
  }

  return (
    <section className="importacion-tarea" aria-labelledby="importacion-filas">
      <h3 id="importacion-filas">Fila por fila</h3>
      <div className="importacion-filtros" role="group" aria-label="Qué filas ver">
        <Button
          aria-pressed={estado === null}
          onClick={() => {
            elegir(null)
          }}
        >
          Todas
        </Button>
        {FILTROS_DE_FILAS.map((filtro) => (
          <Button
            key={filtro}
            aria-pressed={estado === filtro}
            onClick={() => {
              elegir(filtro)
            }}
          >
            {NOMBRE_DEL_FILTRO[filtro]}
          </Button>
        ))}
      </div>
      {filas.isPending ? <LoadingState label="Cargando las filas…" /> : null}
      {filas.isError ? (
        <QueryProblem error={filas.error} onRetry={() => void filas.refetch()} />
      ) : null}
      {filas.data?.items.length === 0 ? <EmptyState title="No hay filas para mostrar" /> : null}
      {filas.data !== undefined && filas.data.items.length > 0 ? (
        <>
          <DataTable
            label="Filas de la planilla"
            columns={COLUMNAS}
            rows={filas.data.items}
            rowKey={({ numero }) => numero}
          />
          <Pagination page={filas.data.page} lastPage={filas.data.lastPage} onChange={setPage} />
        </>
      ) : null}
    </section>
  )
}
