import { Chip } from '@/shared/ui/Chip'
import type { Pieza } from '../api/stockApi'
import { CONSERVACION, GRUPO, SITUACION, sigueEnElVehiculo } from './etiquetas'

/** De un vistazo: dónde está, si ya se puede vender y si alguien la vio de verdad. */
export function EstadoDeLaPieza({ pieza }: { pieza: Pieza }) {
  return (
    <ul className="chips">
      <li>
        <Chip tone={pieza.situacion === 'en_estanteria' ? 'success' : 'muted'}>
          {sigueEnElVehiculo(pieza) ? SITUACION.puesta : SITUACION[pieza.situacion]}
        </Chip>
      </li>
      {GRUPO[pieza.grupo] === null ? null : (
        <li>
          <Chip tone="muted">{GRUPO[pieza.grupo]}</Chip>
        </li>
      )}
      {pieza.confirmacion === 'sugerida' ? (
        <li>
          <Chip tone="warning">A confirmar</Chip>
        </li>
      ) : null}
      {pieza.pendiente_de_habilitacion ? (
        <li>
          <Chip tone="danger">Pendiente de habilitación</Chip>
        </li>
      ) : null}
      {pieza.con_documentacion ? null : (
        <li>
          <Chip tone="muted">Sin documentación</Chip>
        </li>
      )}
      {pieza.estado_conservacion === null ? null : (
        <li>
          <Chip>{CONSERVACION[pieza.estado_conservacion]}</Chip>
        </li>
      )}
    </ul>
  )
}
