import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { cuando } from '@/shared/format/cuando'
import { Pagination } from '@/shared/ui/Pagination'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { ForbiddenError } from '@/shared/api/apiErrors'
import { fetchRecepciones } from '../api/ocupacionApi'
import { queVehiculoEs } from './nombreCorto'

/** Los que llegaron sin estar cargados y siguen así, para que no quede ninguno olvidado (§6.2). */
export function PorIdentificar() {
  const [page, setPage] = useState(1)
  const llegados = useQuery({
    queryKey: ['predio', 'recepciones', 'sin-identificar', page],
    queryFn: () => fetchRecepciones({ sin_identificar: 1, page }),
  })
  // A quien no puede verla, la lista ni le aparece: el 403 ya lo dice la pantalla que la contiene.
  if (llegados.isPending || llegados.error instanceof ForbiddenError) return null
  if (page === 1 && llegados.data?.items.length === 0) return null
  return (
    <section className="ocupacion__por-identificar" aria-label="Por identificar">
      <h2>Por identificar</h2>
      <p>Llegaron sin estar cargados. Administración tiene que completar sus datos.</p>
      {llegados.isError ? (
        <QueryProblem error={llegados.error} onRetry={() => void llegados.refetch()} />
      ) : null}
      <ul className="ocupacion__lista">
        {llegados.data?.items.map((recepcion) => (
          <li key={recepcion.uuid}>
            <strong>{queVehiculoEs(recepcion.vehiculo) || 'Sin patente a la vista'}</strong>
            <span>
              {[recepcion.ubicacion, `llegó ${cuando(recepcion.recibida_at)}`, recepcion.comentario]
                .filter((dato) => dato !== null)
                .join(' · ')}
            </span>
          </li>
        ))}
      </ul>
      <Pagination page={page} lastPage={llegados.data?.lastPage ?? 1} onChange={setPage} />
    </section>
  )
}
