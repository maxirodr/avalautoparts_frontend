import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import type { FiltrosDelMostrador } from '../api/stockApi'
import { CLAVE_EQUIVALENCIAS, fetchEquivalentes } from '../equivalencias/equivalenciasApi'
import { RUTA_EQUIVALENCIAS } from '../rutasDeStock'
import { ResultadosDelMostrador } from './ResultadosDelMostrador'

const ES_ANIO = /^\d{4}$/

/** La pieza, el modelo y el año que hacen falta para saber qué le sirve igual a ese vehículo. */
function vehiculoBuscado({ pieza_catalogo_id, modelo_id, anio }: FiltrosDelMostrador) {
  if (pieza_catalogo_id === undefined || modelo_id === undefined || anio === undefined) return null
  return ES_ANIO.test(anio) ? { pieza_catalogo_id, modelo_id, anio } : null
}

/** En el mostrador (§6.5): las piezas de otros modelos o años que le sirven igual a ese vehículo. */
export function EquivalentesDelMostrador({ filtros }: { filtros: FiltrosDelMostrador }) {
  const vehiculo = vehiculoBuscado(filtros)
  const [pagina, setPagina] = useState(1)
  const equivalentes = useQuery({
    queryKey: [...CLAVE_EQUIVALENCIAS, 'mostrador', vehiculo, pagina],
    queryFn: () =>
      fetchEquivalentes(vehiculo ?? { pieza_catalogo_id: '', modelo_id: '', anio: '' }, pagina),
    enabled: vehiculo !== null,
    placeholderData: keepPreviousData,
  })
  if (vehiculo === null) {
    return filtros.pieza_catalogo_id === undefined ? null : (
      <p className="equivalentes__pista">
        Para ver las equivalentes de otros modelos, buscá con la pieza, el modelo y el año.
      </p>
    )
  }
  return (
    <section className="equivalentes" aria-label="Equivalentes de otros modelos">
      <h2>También le sirven</h2>
      <p>
        Piezas de otros modelos o años que comparten un código de equivalencia con ese vehículo.{' '}
        <Link to={RUTA_EQUIVALENCIAS}>Ver los códigos de equivalencia</Link>
      </p>
      {equivalentes.isPending ? <LoadingState label="Buscando equivalentes…" /> : null}
      <FormMessage message={equivalentes.error?.message} />
      {equivalentes.data?.items.length === 0 ? (
        <p>No hay equivalentes de otros modelos en el stock.</p>
      ) : null}
      {equivalentes.data === undefined || equivalentes.data.items.length === 0 ? null : (
        <ResultadosDelMostrador label="Piezas equivalentes" piezas={equivalentes.data.items} />
      )}
      <Pagination page={pagina} lastPage={equivalentes.data?.lastPage ?? 1} onChange={setPagina} />
    </section>
  )
}
