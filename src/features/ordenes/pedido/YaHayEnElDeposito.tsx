import { Link } from 'react-router'
import { rutaDePieza } from '@/features/stock/rutasDeStock'
import { Chip } from '@/shared/ui/Chip'
import type { PiezaEnDeposito, StockExistente } from '../api/pedidoApi'

interface YaHayEnElDepositoProps {
  /** Null: el servidor avisó al pedir y todavía no se sabe cuáles son. */
  stock: StockExistente | null
  /** El aviso en palabras del servidor, si el pedido volvió rechazado. */
  mensaje: string | null
}

const queVehiculo = ({ rp, vehiculo }: PiezaEnDeposito): string =>
  [
    rp === null ? null : `RP ${rp}`,
    [vehiculo.marca, vehiculo.modelo, vehiculo.version, vehiculo.anio]
      .filter((dato) => dato !== null)
      .join(' '),
  ]
    .filter((dato) => dato !== null && dato !== '')
    .join(' · ')

/** El aviso de stock existente (§6.5): qué hay y dónde. Avisa, no bloquea: el vendedor decide. */
export function YaHayEnElDeposito({ stock, mensaje }: YaHayEnElDepositoProps) {
  const cuantas = stock?.cantidad ?? 0
  return (
    <section className="ordenes-aviso ya-hay" role="status" aria-label="Ya hay en el depósito">
      <p>
        <strong>
          {mensaje ??
            (cuantas === 1
              ? 'Ya hay una pieza igual o equivalente en el depósito.'
              : `Ya hay ${cuantas} piezas iguales o equivalentes en el depósito.`)}
        </strong>
      </p>
      {stock === null ? null : (
        <ul className="ya-hay__piezas">
          {stock.piezas.map((pieza) => (
            <li key={pieza.uuid}>
              <Link to={rutaDePieza(pieza.uuid)}>{queVehiculo(pieza)}</Link>
              <span>{pieza.donde}</span>
              {pieza.oblea === null ? null : <span>Oblea {pieza.oblea}</span>}
              {pieza.equivalente ? (
                <Chip tone="warning">
                  {pieza.codigo_equivalencia === null
                    ? 'Equivalente'
                    : `Equivalente · código ${pieza.codigo_equivalencia}`}
                </Chip>
              ) : (
                <Chip tone="success">Igual</Chip>
              )}
            </li>
          ))}
        </ul>
      )}
      {stock !== null && stock.cantidad > stock.piezas.length ? (
        <p>Se muestran {stock.piezas.length}: el resto está en la consulta de stock.</p>
      ) : null}
      <p>
        Podés venderla desde el depósito o pedir el desarme igual: la decisión queda registrada.
      </p>
    </section>
  )
}
