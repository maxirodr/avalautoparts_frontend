import { useCan } from '@/app/permissions/PermissionsContext'

/** Registra la salida y la llegada: administración o quien lleva la logística (choferes de grúa). */
export function useMueveVehiculos(): boolean {
  const traslada = useCan('casos.trasladar')
  const logistica = useCan('casos.logistica')
  return traslada || logistica
}

/** Emite, corrige y anula traslados y bateas: administración. */
export function useEmiteTraslados(): boolean {
  return useCan('casos.trasladar')
}
