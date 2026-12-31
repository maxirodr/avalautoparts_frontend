import { ESTADO, TONO_DEL_ESTADO } from '@/features/stock/compactacion/textos'
import { Chip } from '@/shared/ui/Chip'
import type { VehiculoEnLogistica } from '../api/logisticaApi'
import { haceCuanto } from '../textos'
import { nombreDeLaParte } from './nombreDeLaParte'

/** Los pedidos a las grúas del vehículo con su estado y su responsable, y lo que ya se decidió con él. */
export function MovimientosDelVehiculo({ vehiculo }: { vehiculo: VehiculoEnLogistica }) {
  if (vehiculo.unidades.length === 0) return <span>Ya no está en ningún lugar</span>
  return (
    <ul className="logistica-unidades">
      {vehiculo.unidades.map((unidad) => (
        <li key={unidad.estructura_uuid ?? 'entero'} className="logistica-celda">
          {unidad.parte === null ? null : (
            <span>
              <Chip tone="muted">{nombreDeLaParte(unidad)}</Chip>{' '}
              {unidad.donde_esta ?? 'Sin ubicar'}
            </span>
          )}
          {unidad.pedidos_a_las_gruas.length === 0 ? (
            <span className="ordenes-donde">Sin pedidos a las grúas</span>
          ) : (
            unidad.pedidos_a_las_gruas.map((pedido) => (
              <span key={pedido.uuid}>
                <Chip tone={pedido.responsable === null ? 'warning' : 'info'}>
                  {pedido.estado_etiqueta}
                </Chip>{' '}
                A {pedido.area_etiqueta} ·{' '}
                {pedido.responsable === null
                  ? 'nadie se hizo cargo todavía'
                  : `lo lleva ${pedido.responsable.nombre}`}{' '}
                · pedido hace {haceCuanto(pedido.pedido_at)}
              </span>
            ))
          )}
          {unidad.envio_a_desarme === null ? null : (
            <span>
              Mandado al desarme de interior:{' '}
              <strong>{unidad.envio_a_desarme.estado_etiqueta}</strong>
              {unidad.envio_a_desarme.mandado_por === null
                ? null
                : ` · lo mandó ${unidad.envio_a_desarme.mandado_por.nombre}`}
            </span>
          )}
          {unidad.se_desarma_el_interior_ahi && unidad.envio_a_desarme === null ? (
            <span className="ordenes-donde">Ya está donde se hace el desarme de interior</span>
          ) : null}
          {unidad.compactacion === null ? null : (
            <span>
              <Chip tone={TONO_DEL_ESTADO[unidad.compactacion]}>{ESTADO[unidad.compactacion]}</Chip>
              {unidad.compactacion === 'retirada' ? null : ' Sigue ocupando su lugar.'}
            </span>
          )}
        </li>
      ))}
    </ul>
  )
}
