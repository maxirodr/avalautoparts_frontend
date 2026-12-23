import { useState } from 'react'
import { Link } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Reenvio } from '../api/bandejaApi'
import { dias, nombreDelVehiculo, rpDe } from '../components/textosDelTramite'
import { EstadoDelReenvio } from '../ficha/EstadoDelReenvio'
import { useReenvios } from '../hooks/useTramites'
import { RUTA_TRAMITES, rutaDelTramite } from '../rutasDeTramites'

const COLUMNAS: readonly Column<Reenvio>[] = [
  {
    header: 'RP',
    cell: ({ tramite }) => (
      <Link className="data-table__link" to={rutaDelTramite(tramite.uuid)}>
        {rpDe(tramite.vehiculo?.rp)}
      </Link>
    ),
  },
  {
    header: 'Vehículo',
    cell: ({ tramite }) => (
      <>
        {nombreDelVehiculo(tramite.vehiculo)}
        <span className="data-table__muted">{tramite.vehiculo?.dominio}</span>
      </>
    ),
  },
  { header: 'Esperando hace', cell: ({ tramite }) => dias(tramite.dias_en_el_estado) },
  {
    header: 'Reenvío',
    cell: (reenvio) =>
      reenvio.medio === null ? (
        <Chip tone="warning">Espera que lo confirmes</Chip>
      ) : (
        <EstadoDelReenvio reenvio={reenvio} />
      ),
  },
  {
    header: 'Cuándo',
    cell: ({ enviado_at, propuesto_at }) =>
      enviado_at === null ? `Propuesto ${cuando(propuesto_at)}` : `Reenviado ${cuando(enviado_at)}`,
  },
]

/** Los reiterativos en su propia pantalla (§6.3): primero los que esperan a una persona. */
export function ReiterativosPage() {
  const [pagina, setPagina] = useState(1)
  const reenvios = useReenvios(pagina)
  if (reenvios.isPending) return <LoadingState label="Cargando los reiterativos…" />
  if (reenvios.isError) {
    return <QueryProblem error={reenvios.error} onRetry={() => void reenvios.refetch()} />
  }
  return (
    <Screen
      title="Reiterativos"
      lead="Bajas en papel que siguen sin aprobación y hay que volver a mandar"
      foot="Nada se reenvía solo: antes de confirmar, mirá en la consulta del ente que el trámite no esté ya aprobado."
      actions={
        <Link className="button-link" to={RUTA_TRAMITES}>
          Volver a la bandeja
        </Link>
      }
    >
      {reenvios.data.items.length === 0 ? (
        <EmptyState title="No hay reiterativos" description="Ninguna baja se quedó parada." />
      ) : (
        <DataTable
          label="Reiterativos"
          columns={COLUMNAS}
          rows={reenvios.data.items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination page={pagina} lastPage={reenvios.data.lastPage} onChange={setPagina} />
    </Screen>
  )
}
