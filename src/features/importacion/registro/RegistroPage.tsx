import { useState } from 'react'
import { Link } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Corrida } from '../api/corridasApi'
import { useCorridas } from '../hooks/useImportacion'
import { rutaDeLaCorrida } from '../rutasDeImportacion'
import { estadoDeLaCorrida } from '../textos'

const COLUMNAS: readonly Column<Corrida>[] = [
  {
    header: 'Planilla',
    cell: ({ uuid, tipo_nombre, archivo }) => (
      <Link to={rutaDeLaCorrida(uuid)}>
        {tipo_nombre}
        {archivo === null ? '' : ` · ${archivo}`}
      </Link>
    ),
  },
  { header: 'Lugar', cell: ({ lugar }) => lugar ?? '—' },
  { header: 'Estado', cell: ({ estado }) => estadoDeLaCorrida(estado) },
  {
    header: 'Filas',
    cell: ({ filas }) =>
      `${String(filas.total)} leídas · ${String(filas.validas)} entran · ${String(filas.rechazadas)} para revisar`,
  },
  { header: 'Subida', cell: ({ subida_at }) => (subida_at === null ? '—' : cuando(subida_at)) },
]

/** Todas las corridas, de la última a la primera. Cada una abre su vista previa. */
export function RegistroPage() {
  const [page, setPage] = useState(1)
  const corridas = useCorridas(page)

  return (
    <section className="importacion-tarea" aria-labelledby="importacion-registro">
      <h2 id="importacion-registro">Registro de corridas</h2>
      {corridas.isPending ? <LoadingState label="Cargando las corridas…" /> : null}
      {corridas.isError ? (
        <QueryProblem error={corridas.error} onRetry={() => void corridas.refetch()} />
      ) : null}
      {corridas.data?.items.length === 0 ? (
        <EmptyState
          title="Todavía no se subió ninguna planilla"
          description="Cada planilla que se sube queda acá, con su vista previa."
        />
      ) : null}
      {corridas.data !== undefined && corridas.data.items.length > 0 ? (
        <>
          <DataTable
            label="Corridas de importación"
            columns={COLUMNAS}
            rows={corridas.data.items}
            rowKey={({ uuid }) => uuid}
          />
          <Pagination
            page={corridas.data.page}
            lastPage={corridas.data.lastPage}
            onChange={setPage}
          />
        </>
      ) : null}
    </section>
  )
}
