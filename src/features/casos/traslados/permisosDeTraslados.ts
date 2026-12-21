import { useCan } from '@/app/permissions/PermissionsContext'

/** Organiza los movimientos: administración o quien lleva la logística. */
export function useMueveVehiculos(): boolean {
  const traslada = useCan('casos.trasladar')
  const logistica = useCan('casos.logistica')
  return traslada || logistica
}
