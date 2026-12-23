import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { cuando, hoy } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import { fetchRecepciones, type RecepcionDelDia } from '../api/ocupacionApi'
import { queVehiculoEs, rpDe } from './nombreCorto'
import { PorIdentificar } from './PorIdentificar'
import './ocupacion.css'

const COLUMNAS: readonly Column<RecepcionDelDia>[] = [
  {
    header: 'Vehículo',
    cell: ({ vehiculo }) => (
      <span className="ocupacion__vehiculo">
        <strong>{rpDe(vehiculo)}</strong> {queVehiculoEs(vehiculo)}
      </span>
    ),
  },
  { header: 'Dónde quedó', cell: ({ ubicacion }) => ubicacion ?? 'Ya no está en el predio' },
  { header: 'Estado', cell: (recepcion) => <EstadoDeLaRecepcion recepcion={recepcion} /> },
  { header: 'Comentario', cell: ({ comentario }) => comentario ?? 'Sin comentario' },
  {
    header: 'Lo recibió',
    cell: ({ recibida_por, recibida_at }) =>
      [recibida_por, cuando(recibida_at)].filter((dato) => dato !== null).join(' · '),
  },
]

/** Lo que entró en el día, para el control diario de administración (§6.2). */
export function RecepcionesPage() {
  const [params, setParams] = useSearchParams()
  const dia = params.get('dia') ?? hoy()
  const page = Number(params.get('pagina') ?? '1')
  const recepciones = useQuery({
    queryKey: ['predio', 'recepciones', dia, page],
    queryFn: () => fetchRecepciones({ dia, page }),
  })

  return (
    <Screen
      title="Recepciones del día"
      lead="Qué entró, dónde quedó y qué comentó quien lo recibió."
    >
      <PorIdentificar />
      <TextField
        label="Día"
        type="date"
        className="ocupacion__dia"
        max={hoy()}
        value={dia}
        onChange={({ target }) => {
          if (target.value !== '') setParams({ dia: target.value })
        }}
      />
      {recepciones.isPending ? <LoadingState /> : null}
      {recepciones.isError ? (
        <QueryProblem error={recepciones.error} onRetry={() => void recepciones.refetch()} />
      ) : null}
      {recepciones.data?.items.length === 0 ? (
        <EmptyState title="Ese día no entró ningún vehículo" description="Probá con otro día." />
      ) : null}
      {recepciones.data === undefined || recepciones.data.items.length === 0 ? null : (
        <DataTable
          label="Recepciones"
          columns={COLUMNAS}
          rows={recepciones.data.items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination
        page={page}
        lastPage={recepciones.data?.lastPage ?? 1}
        onChange={(pagina) => {
          setParams({ dia, pagina: String(pagina) })
        }}
      />
    </Screen>
  )
}

function EstadoDeLaRecepcion({ recepcion }: { recepcion: RecepcionDelDia }) {
  const { apto, motivo_no_apto, falta_identificar, diferencias } = recepcion
  return (
    <span className="chips">
      {falta_identificar ? <Chip tone="warning">Por identificar</Chip> : null}
      {falta_identificar ? null : (
        <Chip tone={apto ? 'success' : 'danger'}>{apto ? 'Apto' : 'No apto'}</Chip>
      )}
      {diferencias === 0 ? null : (
        <Chip tone="warning">
          {diferencias === 1 ? '1 diferencia' : `${String(diferencias)} diferencias`}
        </Chip>
      )}
      {motivo_no_apto === null || falta_identificar ? null : <span>{motivo_no_apto}</span>}
    </span>
  )
}
