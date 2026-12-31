import { useQuery } from '@tanstack/react-query'
import { CLAVE_REMITOS, fetchOpcionesDeRemito } from './remitosApi'

/** De dónde a dónde se puede mandar: las ubicaciones propias en uso. */
export const useLugaresDeRemito = () =>
  useQuery({
    queryKey: [...CLAVE_REMITOS, 'opciones'],
    queryFn: async () => (await fetchOpcionesDeRemito()).data.ubicaciones,
    staleTime: 5 * 60_000,
  })
