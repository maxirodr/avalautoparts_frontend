import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import {
  CLAVE_LOGISTICA_DE_ORDENES,
  fetchLogisticaDeVehiculos,
  type VehiculoEnLogistica,
} from '../api/logisticaApi'
import { PERMISOS_DE_LOGISTICA_DE_ORDENES } from '../permisosDeOrdenes'

export interface LogisticaDeOrdenes {
  /** La persona puede ver esta parte: sin el permiso ni se pide. */
  disponible: boolean
  cargando: boolean
  /** Por qué no se pudo cargar, con el mensaje del servidor. */
  error: Error | null
  reintentar: () => void
  de: (caso: string) => VehiculoEnLogistica | undefined
}

/**
 * La parte de la pantalla de logística que dan las órdenes, para los vehículos que están a la vista. Es una
 * lectura secundaria: si falla, la lista de vehículos sigue en pie y se avisa qué faltó.
 */
export function useLogisticaDeOrdenes(casos: readonly string[]): LogisticaDeOrdenes {
  const disponible = useCanAny(PERMISOS_DE_LOGISTICA_DE_ORDENES)
  const consulta = useQuery({
    queryKey: [...CLAVE_LOGISTICA_DE_ORDENES, casos],
    queryFn: async () => (await fetchLogisticaDeVehiculos(casos)).data,
    enabled: disponible && casos.length > 0,
    placeholderData: keepPreviousData,
  })
  const porCaso = new Map((consulta.data ?? []).map((vehiculo) => [vehiculo.caso_uuid, vehiculo]))
  return {
    disponible,
    cargando: disponible && casos.length > 0 && consulta.isPending,
    error: consulta.error,
    reintentar: () => void consulta.refetch(),
    de: (caso) => porCaso.get(caso),
  }
}
