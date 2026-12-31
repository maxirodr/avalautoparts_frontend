import type { PiezaDeDeposito } from './depositoApi'

/** Los tres momentos de la pieza con documentación: autorizada por el ente, etiquetada, habilitada para vender. */
export function MomentosDeLaPieza({ pieza }: { pieza: PiezaDeDeposito }) {
  if (!pieza.con_documentacion) return null
  const momentos = [
    { nombre: 'Autorizada', hecho: ['autorizada', 'habilitada'].includes(pieza.habilitacion) },
    { nombre: 'Etiquetada', hecho: pieza.oblea?.pegada === true },
    { nombre: 'Habilitada', hecho: pieza.habilitacion === 'habilitada' },
  ]
  return (
    <ol className="momentos" aria-label="Sus tres momentos">
      {momentos.map(({ nombre, hecho }) => (
        <li
          key={nombre}
          className={hecho ? 'momentos__paso momentos__paso--hecho' : 'momentos__paso'}
          aria-label={`${nombre}: ${hecho ? 'sí' : 'todavía no'}`}
        >
          {nombre}
        </li>
      ))}
    </ol>
  )
}

/** La oblea que el ente le asignó, o con qué se la identifica si no lleva. */
export function ObleaQueLeCorresponde({ pieza }: { pieza: PiezaDeDeposito }) {
  const { oblea } = pieza
  return (
    <section className="tarjeta" aria-label="La oblea que le corresponde">
      <span className="tarjeta__titulo">La oblea que le corresponde</span>
      <strong className="tarjeta__oblea">{numero(pieza)}</strong>
      {oblea?.pegada === true ? <span>Ya está pegada.</span> : null}
      {oblea?.perdida === true ? <span>Se perdió: queda registrada.</span> : null}
      {oblea !== null && !oblea.pegada && !oblea.perdida ? (
        <span>Si la oblea que se lee no es la suya, el sistema no la toma.</span>
      ) : null}
    </section>
  )
}

function numero({ oblea, con_documentacion, rp, identificacion }: PiezaDeDeposito): string {
  if (oblea !== null) return oblea.numero
  if (!con_documentacion)
    return rp === null ? identificacion : `Sin documentación · RP ${String(rp)}`
  return 'Todavía no tiene una asignada'
}

/** Cuando el trámite todavía no deja pegarla, se dice en qué paso está. */
export function TramiteQueFalta({ pieza }: { pieza: PiezaDeDeposito }) {
  const { oblea, paso_tramite } = pieza
  if (oblea === null || oblea.se_puede_pegar || oblea.pegada || oblea.perdida) return null
  return (
    <p className="cartel cartel--espera">
      {paso_tramite === null ? null : `El trámite está en: ${paso_tramite}. `}
      La oblea se pega cuando el trámite lo habilita.
    </p>
  )
}
