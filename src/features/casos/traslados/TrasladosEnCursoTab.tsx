import { useState } from 'react'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { ChipDeEstado } from '../componentes/ChipDeEstado'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'
import { useMueveVehiculos } from './permisosDeTraslados'
import { TramosDelTraslado } from './TramosDelTraslado'
import { useTrasladosAbiertos } from './useTraslados'

/** Las órdenes que todavía no terminaron: acá se registra cada salida y cada llegada. */
export function TrasladosEnCursoTab() {
  const mueve = useMueveVehiculos()
  const [pagina, setPagina] = useState(1)
  const [aviso, setAviso] = useState<string | null>(null)
  const traslados = useTrasladosAbiertos(pagina)

  if (traslados.isPending) return <LoadingState label="Cargando los traslados…" />
  if (traslados.isError) {
    return <QueryProblem error={traslados.error} onRetry={() => void traslados.refetch()} />
  }
  const { items, lastPage } = traslados.data
  // Al terminar el último de la página, esa página deja de existir.
  if (!traslados.isPlaceholderData && pagina > lastPage) setPagina(lastPage)

  return (
    <>
      <FormMessage tone="success" message={aviso} />
      {items.length === 0 ? <EmptyState title="No hay ningún traslado en curso" /> : null}
      {items.map((traslado) => (
        <section
          key={traslado.uuid}
          className="casos-parte"
          aria-labelledby={`orden-${traslado.uuid}`}
        >
          <header className="casos-orden">
            <h2 id={`orden-${traslado.uuid}`} className="casos-subtitulo">
              {traslado.vehiculo === null ? '' : `RP ${traslado.vehiculo.rp ?? '—'} · `}
              Orden {traslado.numero_orden}
            </h2>
            <ChipDeEstado estado={traslado.estado} />
            {traslado.vehiculo === null ? null : (
              <span>{vehiculoEnUnRenglon(traslado.vehiculo)}</span>
            )}
            <span>Responsable: {traslado.responsable ?? '—'}</span>
          </header>
          <TramosDelTraslado traslado={traslado} mueve={mueve} onDone={setAviso} />
        </section>
      ))}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </>
  )
}
