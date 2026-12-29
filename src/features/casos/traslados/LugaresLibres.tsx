import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { useLugaresLibres } from './useTraslados'

/** Cuánto entra todavía en cada predio, para decidir adónde va un vehículo. */
export function LugaresLibres() {
  const lugares = useLugaresLibres()
  if (lugares.isPending) return null
  if (lugares.isError) {
    return <QueryProblem error={lugares.error} onRetry={() => void lugares.refetch()} />
  }
  if (lugares.data.length === 0) return null
  return (
    <section aria-label="Lugares libres">
      <h2>Lugares libres</h2>
      <ul className="casos-lugares-libres">
        {lugares.data.map(({ uuid, nombre, libres, tope }) => (
          <li key={uuid}>
            <strong>{nombre}</strong>{' '}
            {libres === 1 ? '1 lugar libre' : `${String(libres)} lugares libres`} de {tope}
          </li>
        ))}
      </ul>
    </section>
  )
}
