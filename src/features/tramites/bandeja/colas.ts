import { COLAS, type Cola } from '../api/bandejaApi'

export const NOMBRE_DE_LA_COLA: Record<Cola, string> = {
  por_enviar: 'Planillas por enviar',
  esperando_aprobacion: 'Esperando al ente',
  finalizar: 'Finalizar',
  por_vencer: 'Por vencer',
  en_camino: 'En camino a Bahía Blanca',
  puede_esperar: 'Puede esperar',
  finalizadas: 'Finalizadas',
}

export const DESCRIPCION_DE_LA_COLA: Record<Cola, string> = {
  por_enviar: 'No se envía hasta que la documentación física está en Bahía Blanca.',
  esperando_aprobacion: 'Ya se mandaron y falta que el ente las apruebe.',
  finalizar: 'El vehículo ya está en el depósito y su trámite todavía no está finalizado.',
  por_vencer: 'Se acerca el fin de los 365 días desde la fecha de fin de trámite.',
  en_camino: 'El vehículo viene en viaje y su trámite todavía no está finalizado.',
  puede_esperar: 'El vehículo no llegó y el trámite no está por vencer.',
  finalizadas: 'Con las piezas habilitadas para la venta.',
}

export const GRUPOS_DE_COLAS: readonly { titulo: string; colas: readonly Cola[] }[] = [
  { titulo: 'La planilla', colas: ['por_enviar', 'esperando_aprobacion'] },
  {
    titulo: 'Qué falta finalizar',
    colas: ['finalizar', 'por_vencer', 'en_camino', 'puede_esperar'],
  },
  { titulo: 'Terminadas', colas: ['finalizadas'] },
]

export const colaDe = (texto: string | null): Cola =>
  COLAS.find((cola) => cola === texto) ?? 'por_enviar'
