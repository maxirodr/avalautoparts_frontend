import { cuando } from '@/shared/format/cuando'
import type { MovimientoDelCaso } from '../api/fichaApi'

/** Todo lo que pasó con el vehículo, lo último primero. */
export function Movimientos({ movimientos }: { movimientos: readonly MovimientoDelCaso[] }) {
  return (
    <section aria-labelledby="movimientos">
      <h2 id="movimientos" className="casos-subtitulo">
        Movimientos
      </h2>
      {movimientos.length === 0 ? (
        <p>Todavía no se registró ningún movimiento.</p>
      ) : (
        <ol className="casos-movimientos">
          {movimientos.map(({ uuid, tipo, fecha, comentario, por }) => (
            <li key={uuid}>
              <strong>{tipo.etiqueta}</strong>
              <span>
                {cuando(fecha)} · {por ?? 'El sistema'}
              </span>
              {comentario === null ? null : <span>{comentario}</span>}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
