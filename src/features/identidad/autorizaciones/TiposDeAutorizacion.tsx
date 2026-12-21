import { DataTable, type Column } from '@/shared/table/DataTable'
import { FormMessage } from '@/shared/ui/FormMessage'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { TipoDeAutorizacion } from './autorizacionesApi'
import { useConfigurarTipo, useTipos } from './useAutorizaciones'

/** Qué acciones esperan a un superior: se cambia con un toque, salvo las que siempre lo piden. */
export function TiposDeAutorizacion() {
  const tipos = useTipos()
  const configurar = useConfigurarTipo()

  if (tipos.isPending) return <LoadingState label="Cargando las acciones…" />
  if (tipos.isError) {
    return <QueryProblem error={tipos.error} onRetry={() => void tipos.refetch()} />
  }
  if (tipos.data.length === 0) {
    return (
      <EmptyState
        title="Todavía no hay acciones que pidan autorización"
        description="Aparecen acá a medida que se suman las pantallas que las usan."
      />
    )
  }
  const columnas: readonly Column<TipoDeAutorizacion>[] = [
    { header: 'Acción', cell: ({ accion }) => accion },
    {
      header: 'Autorización',
      cell: ({ tipo, accion, requiere, se_puede_desactivar }) => (
        <label className="checkbox-field">
          <input
            type="checkbox"
            aria-label={`Pedir autorización para ${accion}`}
            checked={requiere}
            disabled={!se_puede_desactivar || configurar.isPending}
            onChange={(event) => {
              configurar.mutate({ tipo, requiere: event.target.checked })
            }}
          />
          {se_puede_desactivar ? 'Pide autorización' : 'Siempre pide autorización'}
        </label>
      ),
    },
  ]
  return (
    <>
      <FormMessage message={configurar.error?.message} />
      <FormMessage tone="success" message={configurar.data?.message} />
      <DataTable
        label="Qué pide autorización"
        columns={columnas}
        rows={tipos.data}
        rowKey={({ tipo }) => tipo}
      />
    </>
  )
}
