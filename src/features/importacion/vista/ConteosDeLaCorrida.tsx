import type { DetalleDeLaCorrida } from '../api/corridasApi'
import { motivoLegible } from '../textos'

/** Cuántas filas trajo la planilla y qué pasa con cada una. */
export function ConteosDeLaCorrida({ corrida }: { corrida: DetalleDeLaCorrida }) {
  const { total, validas, rechazadas, salteadas, con_aviso } = corrida.filas
  const conteos = [
    ['Filas leídas', total],
    [corrida.estado === 'aplicada' ? 'Cargadas' : 'Entran', validas],
    ['Para revisar', rechazadas],
    ['Salteadas', salteadas],
    ['Con aviso', con_aviso],
  ] as const
  return (
    <>
      <dl className="importacion-conteos" aria-label="Resumen de la planilla">
        {conteos.map(([nombre, cantidad]) => (
          <div key={nombre}>
            <dt>{nombre}</dt>
            <dd>{cantidad}</dd>
          </div>
        ))}
      </dl>
      {salteadas > 0 ? (
        <p>
          Las salteadas son filas más viejas que la fecha elegida en «Traer desde»: no son errores,
          simplemente no se traen.
        </p>
      ) : null}
    </>
  )
}

interface MotivosProps {
  titulo: string
  motivos: Readonly<Record<string, number>>
}

/** Por qué no entraron (o por qué entraron con aviso), agrupado por motivo. */
export function MotivosDeLaCorrida({ titulo, motivos }: MotivosProps) {
  const lista = Object.entries(motivos)
  if (lista.length === 0) return null
  return (
    <section aria-label={titulo}>
      <h3>{titulo}</h3>
      <ul className="importacion-motivos">
        {lista.map(([codigo, cantidad]) => (
          <li key={codigo}>
            {motivoLegible(codigo)}: {cantidad} {cantidad === 1 ? 'fila' : 'filas'}
          </li>
        ))}
      </ul>
    </section>
  )
}
