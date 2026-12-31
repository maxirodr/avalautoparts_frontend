import { Link } from 'react-router'
import type { PiezaDeDeposito } from '../deposito/depositoApi'
import { rutaDePieza } from '../rutasDeStock'

interface PiezasDelVehiculoProps {
  titulo: string
  vacio: string
  piezas: readonly PiezaDeDeposito[]
}

/** Piezas del vehículo que ya no están puestas: las que faltan y las que quedan en el depósito. */
export function PiezasDelVehiculo({ titulo, vacio, piezas }: PiezasDelVehiculoProps) {
  return (
    <section className="compactacion__grupo" aria-label={titulo}>
      <h2>
        {titulo} <span className="compactacion__nota">{piezas.length}</span>
      </h2>
      {piezas.length === 0 ? (
        <p className="compactacion__nota">{vacio}</p>
      ) : (
        <ul className="compactacion__piezas">
          {piezas.map((pieza) => (
            <li key={pieza.uuid}>
              <Link to={rutaDePieza(pieza.uuid)}>{pieza.nombre}</Link>
              <span className="compactacion__nota">
                {pieza.identificacion} · {pieza.donde}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
