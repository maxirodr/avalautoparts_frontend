import { useCan } from '@/app/permissions/PermissionsContext'
import { PERMISO_DE_COMPACTAR } from '@/features/stock/compactacion/permisosDeCompactacion'
import { PERMISO_DE_MANDAR_A_DESARMAR } from '../permisosDeOrdenes'

/** Alguna de las dos decisiones: sin ninguna, la columna no se muestra. */
export function useDecideSobreVehiculos(): boolean {
  const manda = useCan(PERMISO_DE_MANDAR_A_DESARMAR)
  const compacta = useCan(PERMISO_DE_COMPACTAR)
  return manda || compacta
}
