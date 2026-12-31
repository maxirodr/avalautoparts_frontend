import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { CLAVE_MAS_DESARMADOS, fetchMasDesarmados } from '../api/desarmadosApi'
import { PERMISOS_DE_MAS_DESARMADOS } from '../permisosDeOrdenes'
import { RUTA_MAS_DESARMADOS } from '../rutasDeOrdenes'
import { nombreDelVehiculo } from '../textos'
import { NoSePudoCargar } from './NoSePudoCargar'

const CUANTOS = 5

/** Los más desarmados, a la vista de quien decide qué terminar de desarmar o mandar a compactar. */
export function MasDesarmadosResumen() {
  const puede = useCanAny(PERMISOS_DE_MAS_DESARMADOS)
  const lista = useQuery({
    queryKey: [...CLAVE_MAS_DESARMADOS, 1],
    queryFn: () => fetchMasDesarmados(1),
    enabled: puede,
  })
  if (!puede) return null
  if (lista.isError) {
    return (
      <NoSePudoCargar
        que="la lista de los más desarmados"
        error={lista.error}
        onReintentar={() => void lista.refetch()}
      />
    )
  }
  if (lista.data === undefined || lista.data.items.length === 0) return null
  return (
    <section aria-label="Los más desarmados">
      <h2>Los más desarmados</h2>
      <ol className="casos-lugares-libres">
        {lista.data.items.slice(0, CUANTOS).map(({ vehiculo, piezas, porcentaje_desarmado }) => (
          <li key={vehiculo.caso_uuid}>
            <strong>{vehiculo.rp === null ? 'Sin RP' : `RP ${String(vehiculo.rp)}`}</strong>{' '}
            {nombreDelVehiculo(vehiculo)} · {porcentaje_desarmado} % desarmado · le quedan{' '}
            {piezas.puestas} de {piezas.total}
          </li>
        ))}
      </ol>
      <Link to={RUTA_MAS_DESARMADOS}>Ver la lista completa</Link>
    </section>
  )
}
