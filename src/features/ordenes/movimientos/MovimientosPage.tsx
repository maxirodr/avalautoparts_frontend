import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { Tabs, type Tab } from '@/shared/ui/Tabs'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import {
  CLAVE_MOVIMIENTOS,
  fetchMovimientos,
  tomarMovimiento,
  type CualesMovimientos,
} from '../api/movimientosApi'
import { PedidoALasGruas } from './PedidoALasGruas'
import '../ordenes.css'

const SOLAPAS: readonly Tab<CualesMovimientos>[] = [
  { value: 'abiertos', label: 'Por hacer' },
  { value: 'cerrados', label: 'Cerrados' },
]

/** Los pedidos a las grúas (§6.5): vehículos que hay que traer al área de desarme para que salgan sus órdenes. */
export function MovimientosPage() {
  const queryClient = useQueryClient()
  const mueve = useCan('ordenes.mover_vehiculo')
  const [cuales, setCuales] = useState<CualesMovimientos>('abiertos')
  const [pagina, setPagina] = useState(1)
  const [aviso, setAviso] = useState<string | null>(null)
  const pedidos = useQuery({
    queryKey: [...CLAVE_MOVIMIENTOS, cuales, pagina],
    queryFn: () => fetchMovimientos(cuales, pagina),
    placeholderData: keepPreviousData,
  })
  const tomar = useMutation({
    mutationFn: (uuid: string) => tomarMovimiento(uuid),
    onSuccess: ({ message }) => {
      setAviso(message)
    },
    // Si otro lo tomó antes, la lista tiene que mostrarlo.
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLAVE_MOVIMIENTOS }),
  })

  return (
    <Screen
      title="Pedidos a las grúas"
      lead="Vehículos que hay que llevar al área de desarme. Cuando el vehículo queda en su lugar, sus órdenes salen solas."
    >
      <FormMessage tone="success" message={aviso} />
      <FormMessage message={tomar.error?.message} />
      <Tabs
        label="Qué pedidos ver"
        tabs={SOLAPAS}
        value={cuales}
        onChange={(valor) => {
          setCuales(valor)
          setPagina(1)
          setAviso(null)
          tomar.reset()
        }}
      >
        {pedidos.isPending ? <LoadingState /> : null}
        {pedidos.isError ? (
          <QueryProblem error={pedidos.error} onRetry={() => void pedidos.refetch()} />
        ) : null}
        {pedidos.data?.items.length === 0 ? (
          <EmptyState
            title={
              cuales === 'abiertos' ? 'No hay vehículos para mover' : 'Todavía no se cerró ninguno'
            }
            description="El pedido nace solo, cuando se pide una pieza de un vehículo que no está en el área de desarme."
          />
        ) : null}
        {pedidos.data === undefined || pedidos.data.items.length === 0 ? null : (
          <ul className="ordenes-lista" aria-label="Pedidos a las grúas">
            {pedidos.data.items.map((pedido) => (
              <PedidoALasGruas
                key={pedido.uuid}
                pedido={pedido}
                tomando={tomar.isPending && tomar.variables === pedido.uuid}
                {...(mueve
                  ? {
                      onTomar: () => {
                        setAviso(null)
                        tomar.mutate(pedido.uuid)
                      },
                    }
                  : {})}
              />
            ))}
          </ul>
        )}
        <Pagination page={pagina} lastPage={pedidos.data?.lastPage ?? 1} onChange={setPagina} />
      </Tabs>
    </Screen>
  )
}
