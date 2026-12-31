import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import type { EstadoDeMovimiento, Movimiento } from '../api/movimientosApi'
import { haceCuanto, nombreDelVehiculo } from '../textos'

const TONO: Record<EstadoDeMovimiento, 'warning' | 'info' | 'success' | 'muted'> = {
  pendiente: 'warning',
  tomado: 'info',
  cumplido: 'success',
  cancelado: 'muted',
}

interface PedidoALasGruasProps {
  pedido: Movimiento
  tomando: boolean
  /** Sin él, el pedido se ve y no se toma. */
  onTomar?: () => void
}

const plural = (cuantas: number) =>
  cuantas === 1 ? '1 orden lo espera' : `${cuantas} órdenes lo esperan`

/** Un pedido a las grúas: qué vehículo, de dónde a dónde, quién lo lleva y cuánto hace que espera. */
export function PedidoALasGruas({ pedido, tomando, onTomar }: PedidoALasGruasProps) {
  const { vehiculo, destino } = pedido
  const rp = vehiculo?.rp ?? null
  const nombre = rp === null ? 'Vehículo sin RP' : `RP ${rp}`
  const lugares = destino.ubicaciones.map(({ nombre: lugar }) => lugar).join(', ')
  return (
    <li className="ordenes-tarjeta" aria-label={nombre}>
      <span className="ordenes-tarjeta__titulo">
        <strong className="ordenes-rp ordenes-rp--chico">{nombre}</strong>
        {vehiculo === null ? null : <strong>{nombreDelVehiculo(vehiculo)}</strong>}
        {pedido.parte === null ? null : (
          <Chip tone="muted">
            {pedido.parte === 'chasis' ? 'Solo el chasis' : 'Solo la cabina'}
          </Chip>
        )}
        <Chip tone={TONO[pedido.estado]}>{pedido.estado_etiqueta}</Chip>
        {pedido.cliente_esperando ? <Chip tone="danger">Cliente esperando</Chip> : null}
        {pedido.mandado_a_desarmar ? <Chip>Mandado al desarme de interior</Chip> : null}
      </span>
      <dl className="ordenes-datos">
        <div>
          <dt>Está en</dt>
          <dd>{pedido.origen ?? vehiculo?.donde_esta ?? 'Sin ubicar'}</dd>
        </div>
        <div>
          <dt>Llevarlo a</dt>
          <dd>
            {destino.area_etiqueta}
            {lugares === '' ? null : ` · ${lugares}`}
          </dd>
        </div>
        {destino.llego_a === null ? null : (
          <div>
            <dt>Quedó en</dt>
            <dd>{destino.llego_a}</dd>
          </div>
        )}
        <div>
          <dt>Lo lleva</dt>
          <dd>
            {pedido.responsable?.nombre ?? 'Nadie todavía'}
            {pedido.es_mio ? ' (vos)' : null}
          </dd>
        </div>
      </dl>
      <span className="ordenes-donde">
        {[
          pedido.abierto ? plural(pedido.ordenes_esperando) : null,
          `pedido hace ${haceCuanto(pedido.pedido_at)}`,
          pedido.tomado_at === null ? null : `tomado hace ${haceCuanto(pedido.tomado_at)}`,
          pedido.cerrado_at === null ? null : `cerrado hace ${haceCuanto(pedido.cerrado_at)}`,
        ]
          .filter((parte) => parte !== null)
          .join(' · ')}
      </span>
      {onTomar !== undefined && pedido.se_puede_tomar ? (
        <Button
          className="button--primary"
          aria-label={`Lo tomo: ${nombre}`}
          disabled={tomando}
          onClick={onTomar}
        >
          {tomando ? 'Tomándolo…' : 'Lo tomo'}
        </Button>
      ) : null}
    </li>
  )
}
