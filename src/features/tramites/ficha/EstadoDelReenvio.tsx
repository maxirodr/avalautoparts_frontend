import { Chip } from '@/shared/ui/Chip'
import type { UltimoReenvio } from '../api/tramitesApi'

type Envio = Pick<UltimoReenvio, 'medio' | 'correo_registro' | 'envio_estado' | 'envio_error'>

/** Por dónde salió un reiterativo y qué pasó con el correo. */
export function EstadoDelReenvio({ reenvio }: { reenvio: Envio }) {
  if (reenvio.medio === 'por_fuera') return <Chip tone="muted">Mandado por fuera</Chip>
  return (
    <>
      {reenvio.envio_estado === 'enviado' ? <Chip tone="success">Enviado</Chip> : null}
      {reenvio.envio_estado === 'pendiente' ? <Chip>Saliendo</Chip> : null}
      {reenvio.envio_estado === 'fallido' ? <Chip tone="danger">No salió</Chip> : null}
      <span className="data-table__muted">{reenvio.correo_registro}</span>
      {reenvio.envio_error === null ? null : (
        <span className="data-table__muted">{reenvio.envio_error}</span>
      )}
    </>
  )
}
