import { Link } from 'react-router'
import { useResumenDeAvisos } from '../hooks/useAvisos'
import { RUTA_AVISOS } from '../rutasDeAvisos'
import './avisos.css'

/** La campana de la barra: cuántos avisos hay sin leer; toca y abre la bandeja. */
export function Campana() {
  const { data } = useResumenDeAvisos()
  const sinLeer = data?.no_leidos ?? 0

  return (
    <Link
      className="campana"
      to={RUTA_AVISOS}
      aria-label={sinLeer === 0 ? 'Avisos' : `Avisos: ${sinLeer} sin leer`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="campana__icono">
        <path
          d="M12 3a6 6 0 0 0-6 6v4l-2 4h16l-2-4V9a6 6 0 0 0-6-6Zm-2.5 16a2.5 2.5 0 0 0 5 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      {sinLeer === 0 ? null : (
        <span className="campana__cantidad">{sinLeer > 99 ? '99+' : sinLeer}</span>
      )}
    </Link>
  )
}
