import { Link, useParams } from 'react-router'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { Screen } from '@/shared/ui/Screen'
import type { PiezaDeLaLista } from '../api/tramitesApi'
import { nombreDelVehiculo, rpDe } from '../components/textosDelTramite'
import { useTramite } from '../hooks/useTramites'
import { rutaDelTramite } from '../rutasDeTramites'
import '../components/tramites.css'
import './anexo.css'

const COLUMNAS: readonly Column<PiezaDeLaLista>[] = [
  { header: 'Pieza', cell: ({ descripcion }) => descripcion },
  { header: 'Código', cell: ({ codigo }) => codigo ?? '—' },
  { header: 'Número grabado', cell: ({ numero_grabado }) => numero_grabado ?? '—' },
]

/** El anexo que firma y sella el ingeniero (§6.3), para imprimir o guardar como PDF y mandárselo. */
export function AnexoDelIngenieroPage() {
  const { uuid = '' } = useParams()
  const tramite = useTramite(uuid)
  if (tramite.isPending) return <LoadingState label="Armando el anexo…" />
  if (tramite.isError) {
    return <QueryProblem error={tramite.error} onRetry={() => void tramite.refetch()} />
  }
  const { caso, ingeniero, lista } = tramite.data
  const volver = (
    <Link className="button-link" to={rutaDelTramite(uuid)}>
      Volver al trámite
    </Link>
  )
  if (ingeniero.anexo_emitido_at === null) {
    return <EmptyState title="El anexo todavía no se emitió" action={volver} />
  }
  return (
    <div className="anexo">
      <Screen
        title="Anexo para el ingeniero"
        lead="Imprimilo o guardalo como PDF. Vuelve firmado y sellado, con la constancia aparte."
        actions={
          <>
            <Button
              className="button--primary"
              onClick={() => {
                window.print()
              }}
            >
              Imprimir
            </Button>
            {volver}
          </>
        }
      >
        <dl className="tramite-cuentas">
          <Dato titulo="Vehículo">{nombreDelVehiculo(caso)}</Dato>
          <Dato titulo="Dominio">{caso?.dominio ?? '—'}</Dato>
          <Dato titulo="Número interno">{rpDe(caso?.rp)}</Dato>
          <Dato titulo="Emitido">{fecha(ingeniero.anexo_emitido_at)}</Dato>
          <Dato titulo="Código de inscripción">{String(lista.codigo_inscripcion ?? '—')}</Dato>
        </dl>
        <DataTable
          label="Piezas que llevan informe"
          columns={COLUMNAS}
          rows={lista.piezas.filter(({ requiere_ingeniero }) => requiere_ingeniero)}
          rowKey={({ pieza_uuid }) => pieza_uuid}
        />
        <div className="anexo__firma">Firma y sello del ingeniero</div>
      </Screen>
    </div>
  )
}

function Dato({ titulo, children }: { titulo: string; children: string }) {
  return (
    <div className="tramite-cuenta">
      <dt>{titulo}</dt>
      <dd>{children}</dd>
    </div>
  )
}
