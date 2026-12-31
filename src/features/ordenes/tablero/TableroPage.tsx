import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { DataTable } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { Tabs, type Tab } from '@/shared/ui/Tabs'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { CLAVE_ORDENES, fetchOrdenes, type Orden } from '../api/ordenesApi'
import { columnasDelTablero } from './columnasDelTablero'
import { ReasignarDialog } from './ReasignarDialog'
import '../ordenes.css'

type Cuales = 'abiertas' | 'demoradas' | 'cerradas'

const SOLAPAS: readonly Tab<Cuales>[] = [
  { value: 'abiertas', label: 'Abiertas' },
  { value: 'demoradas', label: 'Demoradas' },
  { value: 'cerradas', label: 'Listas y rechazadas' },
]

const VACIO: Record<Cuales, string> = {
  abiertas: 'No hay órdenes abiertas',
  demoradas: 'Ninguna orden está demorada',
  cerradas: 'Todavía no hay órdenes listas ni rechazadas',
}

/** El tablero de órdenes (C.5): uno solo; cada vendedor ve las suyas y el supervisor todas. */
export function TableroPage() {
  const queryClient = useQueryClient()
  const veTodas = useCan('ordenes.ver_todas')
  const reasigna = useCan('ordenes.reasignar')
  const [cuales, setCuales] = useState<Cuales>('abiertas')
  const [pagina, setPagina] = useState(1)
  const [aReasignar, setAReasignar] = useState<Orden | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const ordenes = useQuery({
    queryKey: [...CLAVE_ORDENES, 'lista', cuales, pagina],
    queryFn: () =>
      fetchOrdenes({
        estado: cuales === 'cerradas' ? 'cerradas' : 'abiertas',
        demoradas: cuales === 'demoradas',
        page: pagina,
      }),
    placeholderData: keepPreviousData,
  })
  const columnas = useMemo(() => {
    const base = columnasDelTablero(veTodas)
    if (!reasigna) return base
    return [
      ...base,
      {
        header: 'Reasignar',
        cell: (orden: Orden) =>
          orden.abierta ? (
            <Button
              aria-label={`Reasignar ${orden.pieza.descripcion ?? 'la orden'}`}
              onClick={() => {
                setAviso(null)
                setAReasignar(orden)
              }}
            >
              Reasignar
            </Button>
          ) : null,
      },
    ]
  }, [veTodas, reasigna])

  return (
    <Screen
      title="Órdenes de desarme"
      lead={
        veTodas
          ? 'Todas las órdenes, con hace cuánto está cada una.'
          : 'Las órdenes que pediste, con hace cuánto está cada una.'
      }
      foot="Cada orden le llega al equipo que corresponde; si el vehículo se mueve, la orden lo sigue. Cuando la pieza llega a la sucursal, el sistema le avisa al vendedor que la pidió."
    >
      <FormMessage tone="success" message={aviso} />
      <Tabs
        label="Qué órdenes ver"
        tabs={SOLAPAS}
        value={cuales}
        onChange={(valor) => {
          setCuales(valor)
          setPagina(1)
          setAviso(null)
        }}
      >
        {ordenes.isPending ? <LoadingState /> : null}
        {ordenes.isError ? (
          <QueryProblem error={ordenes.error} onRetry={() => void ordenes.refetch()} />
        ) : null}
        {ordenes.data?.items.length === 0 ? (
          <EmptyState
            title={VACIO[cuales]}
            description="El desarme se pide desde la pieza, en la consulta de stock."
          />
        ) : null}
        {ordenes.data === undefined || ordenes.data.items.length === 0 ? null : (
          <DataTable
            label="Órdenes"
            columns={columnas}
            rows={ordenes.data.items}
            rowKey={({ uuid }) => uuid}
          />
        )}
        <Pagination page={pagina} lastPage={ordenes.data?.lastPage ?? 1} onChange={setPagina} />
      </Tabs>
      {aReasignar === null ? null : (
        <ReasignarDialog
          orden={aReasignar}
          onReasignada={(mensaje) => {
            setAviso(mensaje)
            setAReasignar(null)
            void queryClient.invalidateQueries({ queryKey: CLAVE_ORDENES })
          }}
          onClose={() => {
            setAReasignar(null)
          }}
        />
      )}
    </Screen>
  )
}
