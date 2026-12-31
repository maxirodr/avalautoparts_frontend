import type { EstadoDeConsulta } from './api/consultasApi'
import type { EstadoDeOrden } from './api/ordenesApi'

type Tono = 'info' | 'success' | 'warning' | 'danger' | 'muted'

export const ESTADO_DE_LA_ORDEN: Record<EstadoDeOrden, { texto: string; tono: Tono }> = {
  esperando_autorizacion: { texto: 'Esperando autorización', tono: 'warning' },
  pedida: { texto: 'Pedida', tono: 'muted' },
  esperando_auto: { texto: 'Esperando el auto', tono: 'warning' },
  en_desarme: { texto: 'En desarme', tono: 'warning' },
  lista: { texto: 'Lista', tono: 'success' },
  rechazada: { texto: 'Rechazada', tono: 'danger' },
}

export const ESTADO_DE_LA_CONSULTA: Record<EstadoDeConsulta, { texto: string; tono: Tono }> = {
  abierta: { texto: 'Esperando respuesta', tono: 'warning' },
  respondida: { texto: 'Respondida', tono: 'success' },
  cerrada: { texto: 'Cerrada', tono: 'muted' },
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
