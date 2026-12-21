import { useState } from 'react'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Bandeja } from './autorizacionesApi'
import { PedidosTabla } from './PedidosTabla'
import { useAutorizaciones } from './useAutorizaciones'

export function PedidosDeAutorizacion({ bandeja }: { bandeja: Bandeja }) {
  const [pagina, setPagina] = useState(1)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const pedidos = useAutorizaciones(bandeja, pagina)

  if (pedidos.isPending) return <LoadingState label="Cargando los pedidos…" />
  if (pedidos.isError) {
    return <QueryProblem error={pedidos.error} onRetry={() => void pedidos.refetch()} />
  }
  const { items, lastPage } = pedidos.data
  // Al responder el último de la página, esa página deja de existir.
  if (!pedidos.isPlaceholderData && pagina > lastPage) setPagina(lastPage)

  return (
    <>
      <FormMessage tone="success" message={mensaje} />
      {items.length === 0 ? (
        <EmptyState
          title={
            bandeja === 'mias'
              ? 'No pediste ninguna autorización'
              : 'Ningún pedido espera tu respuesta'
          }
        />
      ) : (
        <PedidosTabla bandeja={bandeja} pedidos={items} onDone={setMensaje} />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </>
  )
}
