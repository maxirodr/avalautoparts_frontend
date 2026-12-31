import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { BuscadorDelMostrador } from '../mostrador/BuscadorDelMostrador'
import { EquivalentesDelMostrador } from '../mostrador/EquivalentesDelMostrador'
import { FiltrosDelMostrador } from '../mostrador/FiltrosDelMostrador'
import { ResultadosDelMostrador } from '../mostrador/ResultadosDelMostrador'
import { useBusquedaEnLaDireccion, useMostrador, useOpciones } from '../mostrador/useMostrador'
import '../mostrador/mostrador.css'

/** La consulta del mostrador (C.4): el «¿lo tenés?» en segundos, sin caminar el predio. */
export function MostradorPage() {
  const { filtros, pagina, irA, hayBusqueda } = useBusquedaEnLaDireccion()
  const opciones = useOpciones()
  const resultado = useMostrador(filtros, pagina, hayBusqueda)

  if (opciones.isPending) return <LoadingState />
  if (opciones.isError) {
    return <QueryProblem error={opciones.error} onRetry={() => void opciones.refetch()} />
  }

  return (
    <Screen
      title="Consulta de stock"
      foot="La pieza pendiente de habilitación se consulta, pero no se factura ni se entrega hasta que termine su trámite. Las piezas sin documentación no llevan oblea: se identifican por el RP de su vehículo."
    >
      <BuscadorDelMostrador opciones={opciones.data} onBuscar={irA} />
      <details className="mas-filtros">
        <summary>Buscar por cada dato</summary>
        <FiltrosDelMostrador
          key={JSON.stringify(filtros)}
          filtros={filtros}
          opciones={opciones.data}
          onBuscar={irA}
        />
      </details>
      {hayBusqueda && resultado.isPending ? <LoadingState /> : null}
      {hayBusqueda && resultado.isError ? (
        <QueryProblem error={resultado.error} onRetry={() => void resultado.refetch()} />
      ) : null}
      {hayBusqueda && resultado.isSuccess ? (
        <>
          <FormMessage tone="info" message={cuantas(resultado.data.total)} />
          {resultado.data.items.length === 0 ? (
            <EmptyState
              title="No está en el stock"
              description="Ninguna pieza coincide con esa búsqueda."
            />
          ) : (
            <ResultadosDelMostrador piezas={resultado.data.items} />
          )}
          <Pagination
            page={pagina}
            lastPage={resultado.data.lastPage}
            onChange={(nueva) => {
              irA(filtros, nueva)
            }}
          />
          <EquivalentesDelMostrador key={JSON.stringify(filtros)} filtros={filtros} />
        </>
      ) : null}
    </Screen>
  )
}

const cuantas = (total: number) => (total === 1 ? '1 resultado' : `${total} resultados`)
