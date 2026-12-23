import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import { Pagination } from '@/shared/ui/Pagination'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { rutaDeSugeridas } from '../rutasDeStock'
import { cuantasPiezas, identidad } from './identidad'
import { fetchVehiculosConSugeridas } from './sugeridasApi'
import './sugeridas.css'

/** Los vehículos que tienen piezas a confirmar: se recorren de a uno (§10). */
export function SugeridasPage() {
  const [pagina, setPagina] = useState(1)
  const vehiculos = useQuery({
    queryKey: ['stock', 'sugeridas', 'vehiculos', pagina],
    queryFn: () => fetchVehiculosConSugeridas(pagina),
    placeholderData: keepPreviousData,
  })
  return (
    <Screen
      title="Piezas sugeridas"
      lead="Elegí un vehículo y confirmá en el lugar qué piezas están."
      foot="Una pieza sugerida ya se consulta en el stock, pero nadie la vio todavía."
    >
      {vehiculos.isPending ? <LoadingState /> : null}
      {vehiculos.isError ? (
        <QueryProblem error={vehiculos.error} onRetry={() => void vehiculos.refetch()} />
      ) : null}
      {vehiculos.isSuccess && vehiculos.data.items.length === 0 ? (
        <EmptyState
          title="No quedan piezas por confirmar"
          description="Cuando entre un vehículo con piezas que nadie vio, aparece acá."
        />
      ) : null}
      {vehiculos.isSuccess ? (
        <>
          <ul className="sugeridas" aria-label="Vehículos">
            {vehiculos.data.items.map((vehiculo) => (
              <li key={vehiculo.uuid}>
                <Link to={rutaDeSugeridas(vehiculo.uuid)} className="sugeridas__vehiculo">
                  {vehiculo.foto_url_miniatura === null ? null : (
                    <img src={urlDeArchivo(vehiculo.foto_url_miniatura)} alt="" />
                  )}
                  <span>
                    <strong>{identidad(vehiculo)}</strong>
                    <span>{vehiculo.ubicacion ?? 'Sin ubicación cargada'}</span>
                    <span>{`${cuantasPiezas(vehiculo.sugeridas)} a confirmar`}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={pagina} lastPage={vehiculos.data.lastPage} onChange={setPagina} />
        </>
      ) : null}
    </Screen>
  )
}
