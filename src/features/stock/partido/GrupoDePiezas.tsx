import { Link } from 'react-router'
import { Button } from '@/shared/ui/Button'
import type { PiezaDeDeposito } from '../deposito/depositoApi'
import { rutaDePieza } from '../rutasDeStock'
import type { TipoDeParte } from './partidoApi'
import { LA_OTRA_PARTE, PASAR_A } from './textos'

interface GrupoDePiezasProps {
  titulo: string
  /** Qué hay en este grupo, en una línea. */
  nota: string
  piezas: readonly PiezaDeDeposito[]
  /** El grupo de una parte del vehículo: de ahí una pieza puede pasar a la otra. */
  parte?: TipoDeParte
  /** Sin él, o si el vehículo no separa la cabina, las piezas no cambian de grupo. */
  onPasar?: ((pieza: PiezaDeDeposito, a: TipoDeParte) => void) | undefined
  pasando: string | null
}

/** Uno de los tres grupos del vehículo: sueltas, chasis o cabina. */
export function GrupoDePiezas(props: GrupoDePiezasProps) {
  const { titulo, nota, piezas, parte, onPasar, pasando } = props
  return (
    <section className="partido__grupo" aria-label={titulo}>
      <h2>
        {titulo} <span className="partido__cuenta">{piezas.length}</span>
      </h2>
      <p className="partido__nota">{nota}</p>
      {piezas.length === 0 ? <p>No hay piezas en este grupo.</p> : null}
      <ul className="partido__piezas">
        {piezas.map((pieza) => (
          <li key={pieza.uuid} aria-label={pieza.nombre}>
            <Link className="partido__pieza" to={rutaDePieza(pieza.uuid)}>
              {pieza.nombre}
            </Link>
            <span className="partido__nota">
              {pieza.identificacion} · {pieza.donde}
            </span>
            {parte === undefined || onPasar === undefined ? null : (
              <Button
                aria-label={`${PASAR_A[LA_OTRA_PARTE[parte]]}: ${pieza.nombre}`}
                disabled={pasando === pieza.uuid}
                onClick={() => {
                  onPasar(pieza, LA_OTRA_PARTE[parte])
                }}
              >
                {PASAR_A[LA_OTRA_PARTE[parte]]}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
