import { useState } from 'react'
import { Link } from 'react-router'
import { pesos } from '@/shared/format/dinero'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { SelectField } from '@/shared/ui/SelectField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Expediente } from './api/casos08Api'
import { facturaDelExpediente } from './componentes/facturaDelExpediente'
import { rutaDelExpediente } from './rutasDeCasos08'
import { useExpedientes, usePendientes } from './useCasos08'
import '@/features/casos/casos.css'

const COLUMNAS: readonly Column<Expediente>[] = [
  {
    header: 'RP',
    cell: ({ caso }) => (
      <Link className="data-table__link casos-rp" to={rutaDelExpediente(caso.uuid)}>
        {caso.rp ?? 'Sin RP'}
      </Link>
    ),
  },
  {
    header: 'Vehículo',
    cell: ({ caso }) => (
      <>
        {[caso.marca, caso.modelo, caso.anio].filter(Boolean).join(' ')}
        <span className="data-table__muted">{caso.dominio}</span>
        {caso.complicado ? <Chip tone="danger">Caso complicado</Chip> : null}
      </>
    ),
  },
  {
    header: 'Radicación y gestión',
    cell: ({ registro_actual, registro, tipo_gestion }) => (
      <>
        {registro_actual ?? registro ?? '—'}
        <span className="data-table__muted">{tipo_gestion}</span>
      </>
    ),
  },
  { header: 'Factura', cell: (expediente) => facturaDelExpediente(expediente) },
  { header: 'Camino', cell: ({ camino }) => camino?.etiqueta ?? '—' },
  {
    header: 'Deuda al entrar',
    cell: ({ deuda_patentes, deuda_multas }) =>
      deuda_patentes === null && deuda_multas === null
        ? '—'
        : pesos((deuda_patentes ?? 0) + (deuda_multas ?? 0)),
  },
]

/** Los 08 abiertos: primero los que falta transferir a nombre de Aval, que es lo que no puede esperar. */
export function Casos08Page() {
  const [filtro, setFiltro] = useState({ pendiente: '', page: 1 })
  const expedientes = useExpedientes(filtro.pendiente, filtro.page)
  const pendientes = usePendientes()

  if (expedientes.isPending) return <LoadingState label="Cargando los 08…" />
  if (expedientes.isError) {
    return <QueryProblem error={expedientes.error} onRetry={() => void expedientes.refetch()} />
  }
  const { items, lastPage, total } = expedientes.data

  return (
    <Screen
      title="Circuito del 08"
      lead="Los vehículos que se compran para revender enteros"
      foot={`Se muestran ${items.length} de ${total} vehículos.`}
    >
      <SelectField
        label="Qué falta hacer"
        placeholder="Todos los abiertos"
        options={(pendientes.data ?? []).map(({ valor, etiqueta, cantidad }) => ({
          value: valor,
          label: `${etiqueta} (${cantidad})`,
        }))}
        value={filtro.pendiente}
        error={pendientes.error?.message}
        onChange={(event) => {
          setFiltro({ pendiente: event.target.value, page: 1 })
        }}
      />
      {items.length === 0 ? (
        <EmptyState title="No hay ningún 08 con eso pendiente" />
      ) : (
        <DataTable
          label="Vehículos del circuito del 08"
          columns={COLUMNAS}
          rows={items}
          rowKey={({ caso }) => caso.uuid}
        />
      )}
      <Pagination
        page={filtro.page}
        lastPage={lastPage}
        onChange={(page) => {
          setFiltro({ ...filtro, page })
        }}
      />
    </Screen>
  )
}
