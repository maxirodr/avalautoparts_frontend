import { Chip } from '@/shared/ui/Chip'
import type { Posicion } from '../api/trasladosApi'
import { useNombreDelLugar } from './useTraslados'

/** El lugar donde está parado, o hacia dónde viaja. */
export function DondeEstaElVehiculo({ posicion }: { posicion: Posicion | null }) {
  const nombre = useNombreDelLugar()
  if (posicion === null) return 'Sin traslados'
  return posicion.en_viaje ? (
    <Chip tone="info">Viajando a {nombre(posicion.destino)}</Chip>
  ) : (
    nombre(posicion.ubicacion)
  )
}
