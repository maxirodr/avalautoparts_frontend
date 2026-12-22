import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { cambiarPedidas, fetchCatalogo } from '../api/catalogoApi'
import { TRAMITES_KEY } from '../hooks/useTramites'
import { CambiarPedidas } from './CambiarPedidas'
import { CatalogoTabla } from './CatalogoTabla'
import { filtrarPiezas, OPCIONES_DE_CUALES } from './filtrarPiezas'
import '../components/tramites.css'

const CATALOGO = [...TRAMITES_KEY, 'catalogo'] as const

/** El catálogo oficial (§6.3): cuáles se piden y cuáles no, con la fecha desde la que rige. */
export function CatalogoPage() {
  const mantiene = useCan('tramites.catalogo')
  const queryClient = useQueryClient()
  const catalogo = useQuery({
    queryKey: CATALOGO,
    queryFn: async () => (await fetchCatalogo()).data,
  })
  const [buscar, setBuscar] = useState('')
  const [cuales, setCuales] = useState('')
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set())
  const cambiar = useMutation({
    mutationFn: cambiarPedidas,
    onSuccess: ({ data }) => {
      queryClient.setQueryData(CATALOGO, data)
      setMarcadas(new Set())
    },
  })
  if (catalogo.isPending) return <LoadingState label="Cargando el catálogo…" />
  if (catalogo.isError) {
    return <QueryProblem error={catalogo.error} onRetry={() => void catalogo.refetch()} />
  }
  const { piezas, pedidas } = catalogo.data
  const visibles = filtrarPiezas(piezas, buscar, cuales)

  return (
    <Screen
      title="Catálogo de piezas"
      lead={`${pedidas} piezas se piden hoy, de las ${piezas.length} del listado oficial`}
      foot="Dejar de pedir una pieza rige de ahí en adelante: lo que ya está en stock conserva su historia y se sigue vendiendo."
    >
      <div className="screen__filters">
        <TextField
          label="Buscar por pieza o código"
          type="search"
          autoComplete="off"
          value={buscar}
          onChange={(event) => {
            setBuscar(event.target.value)
          }}
        />
        <SelectField
          label="Cuáles"
          placeholder="Todas"
          options={OPCIONES_DE_CUALES}
          value={cuales}
          onChange={(event) => {
            setCuales(event.target.value)
          }}
        />
      </div>
      {mantiene ? (
        <CambiarPedidas
          cuantas={marcadas.size}
          pending={cambiar.isPending}
          onCambiar={(pedida, desde) => {
            cambiar.mutate({ piezas: [...marcadas], pedida, desde })
          }}
        />
      ) : null}
      <FormMessage message={cambiar.error?.message} />
      <FormMessage tone="success" message={cambiar.data?.message} />
      {visibles.length === 0 ? (
        <EmptyState title="Ninguna pieza con esos filtros" />
      ) : (
        <CatalogoTabla
          piezas={visibles}
          marcadas={marcadas}
          onMarcar={mantiene ? setMarcadas : null}
        />
      )}
    </Screen>
  )
}
