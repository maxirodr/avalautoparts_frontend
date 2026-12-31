import type { EstadoDeConsulta } from './api/consultasApi'
import type { Parte } from './api/comun'
import type { EstadoDeOrden } from './api/ordenesApi'

type Tono = 'info' | 'success' | 'warning' | 'danger' | 'muted'

/** El color de cada estado; la palabra la manda el servidor (`estado_etiqueta`). */
export const TONO_DE_LA_ORDEN: Record<EstadoDeOrden, Tono> = {
  esperando_autorizacion: 'warning',
  pedida: 'muted',
  esperando_auto: 'warning',
  en_desarme: 'warning',
  lista: 'success',
  rechazada: 'danger',
}

export const TONO_DE_LA_CONSULTA: Record<EstadoDeConsulta, Tono> = {
  abierta: 'warning',
  respondida: 'success',
  cerrada: 'muted',
}

const MINUTO_MS = 60_000

/** «25 min», «3 h», «2 d»: cuánto pasó desde ese momento. */
export function haceCuanto(iso: string, ahora: Date = new Date()): string {
  const minutos = Math.max(0, Math.floor((ahora.getTime() - new Date(iso).getTime()) / MINUTO_MS))
  if (minutos < 60) return `${minutos} min`
  const horas = Math.floor(minutos / 60)
  return horas < 48 ? `${horas} h` : `${Math.floor(horas / 24)} d`
}

interface Rodado {
  marca: string | null
  modelo: string | null
  anio: number | null
}

/** «Volkswagen Amarok 2016», con lo que se sepa. */
export const nombreDelVehiculo = ({ marca, modelo, anio }: Rodado): string =>
  [marca, modelo, anio].filter((parte) => parte !== null).join(' ')

export const nombreDeLaPieza = ({ descripcion }: { descripcion: string | null }): string =>
  descripcion ?? 'Pieza sin nombre en el catálogo'

/** «La Loma · C-3»: dónde está hoy el vehículo; si viaja, la ubicación a la que le toca la orden. */
export const dondeEsta = (
  vehiculo: { donde_esta: string | null } | null,
  ubicacion: string | null,
): string => vehiculo?.donde_esta ?? ubicacion ?? 'Sin lugar todavía'

/** «En el chasis» o «En la cabina»: en qué parte del vehículo partido está la pieza. Entero, nada. */
export const enQueParte = (parte: Parte): string | null =>
  parte === null ? null : parte === 'chasis' ? 'En el chasis' : 'En la cabina'

/** Dónde ir a buscar la pieza: con el vehículo partido, la parte que la tiene y el lugar de esa parte. */
export const dondeDeLaOrden = (orden: {
  vehiculo: { donde_esta: string | null } | null
  ubicacion: string | null
  parte: Parte
}): string =>
  [enQueParte(orden.parte), dondeEsta(orden.vehiculo, orden.ubicacion)]
    .filter((dato) => dato !== null)
    .join(' · ')
