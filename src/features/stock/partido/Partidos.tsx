import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { rutaDeVehiculo } from '../rutasDeStock'
import { CLAVE_PARTIDO, fetchPartesGuardadas } from './partidoApi'
import { NOMBRE_DE_LA_PARTE } from './textos'
import './partido.css'

/** Los vehículos partidos como los ve el depósito: una entrada por parte guardada, con su lugar. */
export function Partidos() {
  const [pagina, setPagina] = useState(1)
  const partes = useQuery({
    queryKey: [...CLAVE_PARTIDO, 'guardadas', pagina],
    queryFn: () => fetchPartesGuardadas(pagina),
    placeholderData: keepPreviousData,
  })
  if (partes.isPending) return <LoadingState />
  if (partes.isError) {
    return <QueryProblem error={partes.error} onRetry={() => void partes.refetch()} />
  }
  if (partes.data.items.length === 0) {
    return (
      <EmptyState
        title="No hay vehículos partidos"
        description="Un vehículo se parte desde sus piezas: buscá su lote por RP y abrí las piezas del vehículo."
      />
    )
  }
  return (
    <>
      <ul className="partido__partes" aria-label="Partes guardadas">
        {partes.data.items.map((parte) => {
          const nombre = `${NOMBRE_DE_LA_PARTE[parte.tipo]} · RP ${parte.rp ?? '—'}`
          return (
            <li key={parte.uuid} className="partido__parte" aria-label={nombre}>
              {parte.caso_uuid === null ? (
                <strong>{nombre}</strong>
              ) : (
                <Link className="partido__pieza" to={rutaDeVehiculo(parte.caso_uuid)}>
                  {nombre}
                </Link>
              )}
              <span>
                {parte.vehiculo ?? 'Vehículo sin datos'} · {parte.ubicacion}
              </span>
              <span className="partido__nota">
                {parte.piezas_puestas === 1
                  ? '1 pieza puesta'
                  : `${String(parte.piezas_puestas)} piezas puestas`}
              </span>
            </li>
          )
        })}
      </ul>
      <Pagination page={pagina} lastPage={partes.data.lastPage} onChange={setPagina} />
    </>
  )
}
