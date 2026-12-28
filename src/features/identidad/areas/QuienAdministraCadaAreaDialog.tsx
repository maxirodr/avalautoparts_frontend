import { DataTable, type Column } from '@/shared/table/DataTable'
import { Dialog } from '@/shared/ui/Dialog'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { AreaConAdministradores } from './areasApi'
import { useAreas } from './useAreas'

const columnas: readonly Column<AreaConAdministradores>[] = [
  { header: 'Área', cell: ({ nombre, activo }) => (activo ? nombre : `${nombre} (inactiva)`) },
  {
    header: 'Quién la administra',
    cell: ({ administradores }) =>
      administradores.length === 0
        ? 'Nadie: la administra el administrador general'
        : administradores
            .map(({ nombre, activo }) => (activo ? nombre : `${nombre} · sin acceso`))
            .join(', '),
  },
]

/** Las áreas y quién administra cada una, para quien solo consulta (§2: ve todo y no modifica). */
export function QuienAdministraCadaAreaDialog({ onClose }: { onClose: () => void }) {
  const areas = useAreas()

  return (
    <Dialog
      title="Quién administra cada área"
      description="Desde acá no podés cambiar nada."
      onClose={onClose}
    >
      {areas.isPending ? <LoadingState label="Cargando las áreas…" /> : null}
      {areas.isError ? (
        <QueryProblem error={areas.error} onRetry={() => void areas.refetch()} />
      ) : null}
      {areas.data === undefined ? null : (
        <DataTable
          label="Áreas y quién las administra"
          columns={columnas}
          rows={areas.data}
          rowKey={({ uuid }) => uuid}
        />
      )}
    </Dialog>
  )
}
