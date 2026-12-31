import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { Tabs, type Tab } from '@/shared/ui/Tabs'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { FaltanteEnLista } from './FaltanteEnLista'
import { CLAVE_FALTANTES, fetchFaltantes, type Cuales } from './faltantesApi'
import { ResolverFaltanteDialog } from './ResolverFaltanteDialog'
import { ResumenDeFaltantes } from './ResumenDeFaltantes'
import './faltantes.css'

const SOLAPAS: readonly Tab<Cuales>[] = [
  { value: 'abiertos', label: 'Por resolver' },
  { value: 'resueltos', label: 'Resueltos' },
]

/** El control de faltantes (C.4): lo que el sistema dice que está, contra lo que hay en el estante. */
export function FaltantesPage() {
  const resuelve = useCan('stock.resolver_faltante')
  const [cuales, setCuales] = useState<Cuales>('abiertos')
  const [pagina, setPagina] = useState(1)
  const [abierto, setAbierto] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const faltantes = useQuery({
    queryKey: [...CLAVE_FALTANTES, 'lista', cuales, pagina],
    queryFn: () => fetchFaltantes(cuales, pagina),
    placeholderData: keepPreviousData,
  })
  const aResolver = faltantes.data?.items.find(({ uuid }) => uuid === abierto)

  return (
    <Screen
      title="Control de faltantes"
      lead="Lo que el sistema dice que está, contra lo que hay en el estante. Cada diferencia queda con su motivo y quién la cargó."
    >
      {faltantes.isError ? null : <ResumenDeFaltantes />}
      <FormMessage tone="success" message={aviso} />
      <Tabs
        label="Qué diferencias ver"
        tabs={SOLAPAS}
        value={cuales}
        onChange={(valor) => {
          setCuales(valor)
          setPagina(1)
          setAviso(null)
        }}
      >
        {faltantes.isPending ? <LoadingState /> : null}
        {faltantes.isError ? (
          <QueryProblem error={faltantes.error} onRetry={() => void faltantes.refetch()} />
        ) : null}
        {faltantes.data?.items.length === 0 ? (
          <EmptyState
            title={
              cuales === 'abiertos'
                ? 'No hay diferencias por resolver'
                : 'Todavía no se resolvió ninguna diferencia'
            }
            description="La registra quien busca una pieza y no la encuentra, o queda sola cuando una pieza no llega con su remito interno."
          />
        ) : null}
        {faltantes.data === undefined || faltantes.data.items.length === 0 ? null : (
          <ul className="faltantes" aria-label="Diferencias">
            {faltantes.data.items.map((faltante) => (
              <FaltanteEnLista
                key={faltante.uuid}
                faltante={faltante}
                onResolver={
                  resuelve
                    ? () => {
                        setAviso(null)
                        setAbierto(faltante.uuid)
                      }
                    : undefined
                }
              />
            ))}
          </ul>
        )}
        <Pagination page={pagina} lastPage={faltantes.data?.lastPage ?? 1} onChange={setPagina} />
      </Tabs>
      {aResolver === undefined ? null : (
        <ResolverFaltanteDialog
          faltante={aResolver}
          onListo={(mensaje) => {
            setAviso(mensaje)
            setAbierto(null)
          }}
          onClose={() => {
            setAbierto(null)
          }}
        />
      )}
    </Screen>
  )
}
