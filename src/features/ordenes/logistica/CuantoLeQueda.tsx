import type { VehiculoEnLogistica } from '../api/logisticaApi'

const piezas = (cuantas: number) => (cuantas === 1 ? '1 pieza' : `${String(cuantas)} piezas`)

/** Cuánto le queda por desarmar al vehículo, y cuántas órdenes tiene abiertas. */
export function CuantoLeQueda({ vehiculo }: { vehiculo: VehiculoEnLogistica }) {
  const { desarme, ordenes_abiertas: abiertas } = vehiculo
  return (
    <span className="logistica-celda">
      {desarme === null ? (
        <span>Sin piezas cargadas</span>
      ) : (
        <>
          <strong>
            {desarme.le_quedan === 0
              ? 'No le queda nada puesto'
              : `Le quedan ${piezas(desarme.le_quedan)} de ${String(desarme.cargadas)}`}
          </strong>
          <span className="ordenes-donde">{desarme.porcentaje} % desarmado</span>
        </>
      )}
      {abiertas === 0 ? null : (
        <span className="ordenes-donde">
          {abiertas === 1 ? '1 orden abierta' : `${String(abiertas)} órdenes abiertas`}
        </span>
      )}
    </span>
  )
}
