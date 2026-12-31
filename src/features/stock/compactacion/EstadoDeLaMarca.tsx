import { Link } from 'react-router'
import { rutaDeAutorizacion } from '@/features/identidad/session/navegacionDeSesion'
import { cuando } from '@/shared/format/cuando'
import { Chip } from '@/shared/ui/Chip'
import type { Compactacion } from './compactacionApi'
import { ESTADO, TONO_DEL_ESTADO } from './textos'

interface EstadoDeLaMarcaProps {
  compactacion: Compactacion
  dondeEsta: string | null
}

/** Cómo quedó la marca. Marcado no es retirado: mientras el servidor diga que ocupa su lugar, se dice. */
export function EstadoDeLaMarca({ compactacion, dondeEsta }: EstadoDeLaMarcaProps) {
  const { estado, autorizacion_uuid: autorizacion } = compactacion
  return (
    <div className="compactacion__estado">
      <Chip tone={TONO_DEL_ESTADO[estado]}>{ESTADO[estado]}</Chip>
      {estado === 'esperando_autorizacion' ? (
        <span>
          Tiene algo pendiente: no queda marcado hasta que lo autorice un superior.{' '}
          {autorizacion === null ? null : (
            <Link to={rutaDeAutorizacion(autorizacion)}>Ver el pedido de autorización</Link>
          )}
        </span>
      ) : null}
      {estado === 'marcada' && compactacion.ocupa_su_lugar ? (
        <span>
          Sigue ocupando su lugar{dondeEsta === null ? '' : ` (${dondeEsta})`} hasta que se lo
          lleven.
        </span>
      ) : null}
      {estado === 'retirada' ? (
        <span>
          {compactacion.retirado_at === null
            ? 'Ya se lo llevaron.'
            : `Se lo llevaron ${cuando(compactacion.retirado_at)}.`}
        </span>
      ) : null}
      {estado === 'no_autorizada' ? (
        <span>
          {compactacion.motivo_no_autorizada === null
            ? 'El superior no lo autorizó. Se puede volver a pedir.'
            : `El superior no lo autorizó: ${compactacion.motivo_no_autorizada}`}
        </span>
      ) : null}
      {compactacion.motivo === null ? null : (
        <span className="compactacion__nota">Motivo: «{compactacion.motivo}»</span>
      )}
    </div>
  )
}
