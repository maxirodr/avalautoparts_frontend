import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { NOMBRE_DEL_TIPO, type Oblea } from '../api/obleasApi'
import { rpDe } from '../components/textosDelTramite'
import { PlanillasTabla } from '../planilla/PlanillasTabla'
import { usePlanillas } from '../planilla/usePlanillas'
import { useParaPegar } from './useObleas'
import '../components/tramites.css'

/** Lo que el depósito puede pegar hoy (§6.4), con la planilla del ente a mano para imprimirla. */
export function ParaPegarPage() {
  const [pagina, setPagina] = useState(1)
  const [planillasDe, setPlanillasDe] = useState<Oblea | null>(null)
  const obleas = useParaPegar(pagina)
  if (obleas.isPending) return <LoadingState label="Cargando las obleas…" />
  if (obleas.isError) {
    return <QueryProblem error={obleas.error} onRetry={() => void obleas.refetch()} />
  }
  const columnas: readonly Column<Oblea>[] = [
    { header: 'RP', cell: ({ rp }) => rpDe(rp) },
    { header: 'Pieza', cell: ({ pieza }) => pieza ?? '—' },
    { header: 'Oblea', cell: ({ numero }) => <span className="oblea-numero">{numero}</span> },
    { header: 'Tipo', cell: ({ tipo }) => NOMBRE_DEL_TIPO[tipo] },
    {
      header: 'Planilla',
      cell: (oblea) => (
        <Button
          aria-label={`Planilla de ${rpDe(oblea.rp)} · ${oblea.numero}`}
          onClick={() => {
            setPlanillasDe(oblea)
          }}
        >
          Ver la planilla
        </Button>
      ),
    },
  ]
  return (
    <Screen
      title="Obleas para pegar"
      lead="Las piezas que ya tienen su oblea asignada y el trámite las deja pegar"
    >
      {obleas.data.items.length === 0 ? (
        <EmptyState title="No hay obleas para pegar" />
      ) : (
        <DataTable
          label="Obleas para pegar"
          columns={columnas}
          rows={obleas.data.items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination page={pagina} lastPage={obleas.data.lastPage} onChange={setPagina} />
      {planillasDe === null || planillasDe.tramite_uuid === null ? null : (
        <PlanillasDialog
          titulo={`Planilla de ${rpDe(planillasDe.rp)}`}
          tramite={planillasDe.tramite_uuid}
          onClose={() => {
            setPlanillasDe(null)
          }}
        />
      )}
    </Screen>
  )
}

function PlanillasDialog(props: { titulo: string; tramite: string; onClose: () => void }) {
  const planillas = usePlanillas(props.tramite)
  return (
    <Dialog title={props.titulo} closeLabel="Cerrar" onClose={props.onClose}>
      {planillas.isPending ? <LoadingState /> : null}
      <FormMessage message={planillas.error?.message} />
      {planillas.data === undefined ? null : <PlanillasTabla planillas={planillas.data} />}
    </Dialog>
  )
}
