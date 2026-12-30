import { useState } from 'react'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { useVentasPendientes } from '../hooks/useCambio'
import { VentaPendienteCard } from './VentaPendienteCard'

/**
 * Lo vendido por el sistema viejo que no se descontó solo del stock: no coincide con ninguna
 * pieza o coincide con más de una. Se elige cuál se vendió, o se descarta.
 */
export function VentasPendientesPage() {
  const [page, setPage] = useState(1)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const ventas = useVentasPendientes(page)

  return (
    <section className="importacion-tarea" aria-labelledby="importacion-ventas">
      <h2 id="importacion-ventas">Ventas para resolver</h2>
      <p>
        Salen de la carga diaria del listado de ventas del sistema viejo («Listado diario de ventas
        del sistema viejo» en Subir planilla).
      </p>
      <FormMessage tone="success" message={mensaje} />
      {ventas.isPending ? <LoadingState label="Cargando las ventas…" /> : null}
      {ventas.isError ? (
        <QueryProblem error={ventas.error} onRetry={() => void ventas.refetch()} />
      ) : null}
      {ventas.data?.items.length === 0 ? (
        <EmptyState
          title="No hay ventas para resolver"
          description="Todo lo vendido por el sistema viejo ya se descontó del stock."
        />
      ) : null}
      {ventas.data !== undefined && ventas.data.items.length > 0 ? (
        <>
          <ul className="importacion-ventas" aria-label="Ventas sin descontar">
            {ventas.data.items.map((venta) => (
              <VentaPendienteCard key={venta.uuid} venta={venta} onResuelta={setMensaje} />
            ))}
          </ul>
          <Pagination page={ventas.data.page} lastPage={ventas.data.lastPage} onChange={setPage} />
        </>
      ) : null}
    </section>
  )
}
