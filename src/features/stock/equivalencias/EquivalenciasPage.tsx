import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { EquivalenciaDialog } from './EquivalenciaDialog'
import {
  CLAVE_EQUIVALENCIAS,
  eliminarEquivalencia,
  fetchEquivalencias,
  fetchOpcionesDeEquivalencias,
  type Equivalencia,
  type FiltrosDeEquivalencias as Filtros,
} from './equivalenciasApi'
import { FiltrosDeEquivalencias } from './FiltrosDeEquivalencias'
import { PERMISO_DE_ARMAR_EQUIVALENCIAS } from './permisosDeEquivalencias'
import { TablaDeEquivalencias } from './TablaDeEquivalencias'
import './equivalencias.css'

const SIN_FILTROS: Filtros = { buscar: '', pieza_catalogo_id: '', modelo_id: '' }

/** Los códigos de equivalencia (§6.5): qué pieza le sirve a qué modelos. Los arma el cliente; los ve quien consulta. */
export function EquivalenciasPage() {
  const queryClient = useQueryClient()
  const arma = useCan(PERMISO_DE_ARMAR_EQUIVALENCIAS)
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  const [pagina, setPagina] = useState(1)
  const [aviso, setAviso] = useState<string | null>(null)
  /** `nueva`: alta; una equivalencia: edición. */
  const [abierta, setAbierta] = useState<Equivalencia | 'nueva' | null>(null)
  const [aEliminar, setAEliminar] = useState<Equivalencia | null>(null)
  const opciones = useQuery({
    queryKey: [...CLAVE_EQUIVALENCIAS, 'opciones'],
    queryFn: async () => (await fetchOpcionesDeEquivalencias()).data,
    staleTime: 5 * 60_000,
  })
  const lista = useQuery({
    queryKey: [...CLAVE_EQUIVALENCIAS, 'lista', filtros, pagina],
    queryFn: () => fetchEquivalencias(filtros, pagina),
    placeholderData: keepPreviousData,
  })
  const alCambiar = (mensaje: string | null) => {
    setAviso(mensaje)
    setAbierta(null)
    setAEliminar(null)
    void queryClient.invalidateQueries({ queryKey: [...CLAVE_EQUIVALENCIAS, 'lista'] })
  }
  const eliminar = useMutation({
    mutationFn: (uuid: string) => eliminarEquivalencia(uuid),
    onSuccess: ({ message }) => {
      alCambiar(message)
    },
  })
  const hayFiltros = filtros !== SIN_FILTROS

  if (opciones.isPending) return <LoadingState />
  if (opciones.isError) {
    return <QueryProblem error={opciones.error} onRetry={() => void opciones.refetch()} />
  }
  return (
    <Screen
      title="Códigos de equivalencia"
      lead="Qué pieza le sirve igual a qué modelos y años. El aviso de stock y la consulta del mostrador la usan."
      actions={
        arma ? (
          <Button
            className="button--primary"
            onClick={() => {
              setAviso(null)
              setAbierta('nueva')
            }}
          >
            Agregar un código
          </Button>
        ) : undefined
      }
    >
      <FormMessage tone="success" message={aviso} />
      <FiltrosDeEquivalencias
        opciones={opciones.data}
        onBuscar={(nuevos) => {
          setFiltros(nuevos)
          setPagina(1)
        }}
      />
      {lista.isPending ? <LoadingState /> : null}
      {lista.isError ? (
        <QueryProblem error={lista.error} onRetry={() => void lista.refetch()} />
      ) : null}
      {lista.data?.items.length === 0 ? (
        <EmptyState
          title={
            hayFiltros
              ? 'Ningún código coincide con esa búsqueda'
              : 'Todavía no hay códigos de equivalencia'
          }
          description={
            arma
              ? 'Cada código junta los modelos y años a los que les sirve la misma pieza.'
              : 'Los arma quien conoce la compatibilidad entre modelos.'
          }
        />
      ) : null}
      {lista.data === undefined || lista.data.items.length === 0 ? null : (
        <TablaDeEquivalencias
          equivalencias={lista.data.items}
          {...(arma
            ? {
                onEditar: (equivalencia: Equivalencia) => {
                  setAviso(null)
                  setAbierta(equivalencia)
                },
                onEliminar: (equivalencia: Equivalencia) => {
                  setAviso(null)
                  eliminar.reset()
                  setAEliminar(equivalencia)
                },
              }
            : {})}
        />
      )}
      <Pagination page={pagina} lastPage={lista.data?.lastPage ?? 1} onChange={setPagina} />
      {abierta === null ? null : (
        <EquivalenciaDialog
          equivalencia={abierta === 'nueva' ? null : abierta}
          opciones={opciones.data}
          onGuardada={alCambiar}
          onClose={() => {
            setAbierta(null)
          }}
        />
      )}
      {aEliminar === null ? null : (
        <ConfirmDialog
          title={`Eliminar el código ${aEliminar.codigo}`}
          description="Esos modelos dejan de figurar como equivalentes para esa pieza. Las piezas del stock no cambian."
          confirmLabel="Eliminar el código"
          pending={eliminar.isPending}
          error={eliminar.error?.message}
          onConfirm={() => {
            eliminar.mutate(aEliminar.uuid)
          }}
          onClose={() => {
            setAEliminar(null)
          }}
        />
      )}
    </Screen>
  )
}
