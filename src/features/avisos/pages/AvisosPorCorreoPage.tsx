import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { PreferenciaDeCorreo } from '../api/preferenciasApi'
import { useGuardarPreferencia, usePreferencias } from '../hooks/useCorreo'

/** Quién recibe los avisos también por correo, persona por persona (§4). */
export function AvisosPorCorreoPage() {
  const [pagina, setPagina] = useState(1)
  const preferencias = usePreferencias(pagina)
  const guardar = useGuardarPreferencia()

  if (preferencias.isPending) return <LoadingState label="Cargando las personas…" />
  if (preferencias.isError) {
    return <QueryProblem error={preferencias.error} onRetry={() => void preferencias.refetch()} />
  }
  const columnas: readonly Column<PreferenciaDeCorreo>[] = [
    {
      header: 'Persona',
      cell: ({ nombre, usuario }) => (
        <>
          {nombre}
          <span className="data-table__muted">{usuario}</span>
        </>
      ),
    },
    { header: 'Correo', cell: ({ email }) => email ?? 'Sin correo' },
    {
      header: 'Avisos por correo',
      cell: ({ uuid, nombre, recibir_email }) => {
        const guardando = guardar.isPending && guardar.variables.uuid === uuid
        return (
          <label className="checkbox-field">
            <input
              type="checkbox"
              aria-label={`Avisos por correo para ${nombre}`}
              checked={guardando ? guardar.variables.recibir_email : recibir_email}
              disabled={guardar.isPending}
              onChange={(event) => {
                guardar.mutate({ uuid, recibir_email: event.target.checked })
              }}
            />
            También por correo
          </label>
        )
      },
    },
  ]
  const { items, lastPage } = preferencias.data

  return (
    <Screen
      title="Avisos por correo"
      lead="Todos reciben sus avisos dentro del sistema; acá elegís a quién le llegan además por correo"
    >
      <FormMessage message={guardar.error?.message} />
      <FormMessage tone="success" message={guardar.data?.message} />
      {items.length === 0 ? (
        <EmptyState title="No hay personas con acceso" />
      ) : (
        <DataTable
          label="Avisos por correo"
          columns={columnas}
          rows={items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </Screen>
  )
}
