import { Link } from 'react-router'
import { useEmisor, useSinEnviar } from '@/shared/offline/useEnvios'
import { RUTA_SIN_ENVIAR } from './rutasDeEnvios'
import './envios.css'

/** En la barra, en todas las pantallas: cuánto quedó sin enviar en este equipo (ADR-006 §3). */
export function AvisoSinEnviar() {
  useEmisor()
  const cuantos = useSinEnviar().length
  if (cuantos === 0) return null
  return (
    <Link className="sin-enviar" to={RUTA_SIN_ENVIAR}>
      {cuantos} sin enviar
    </Link>
  )
}
