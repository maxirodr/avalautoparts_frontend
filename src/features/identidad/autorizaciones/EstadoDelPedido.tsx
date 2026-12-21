import { Chip } from '@/shared/ui/Chip'
import type { Autorizacion } from './autorizacionesApi'

const TONOS = {
  pendiente: 'warning',
  aprobada: 'success',
  consumida: 'success',
  rechazada: 'danger',
  vencida: 'muted',
} as const

export function EstadoDelPedido({ autorizacion }: { autorizacion: Autorizacion }) {
  return <Chip tone={TONOS[autorizacion.estado]}>{autorizacion.estado_etiqueta}</Chip>
}
