import { Link } from 'react-router'
import { rutaDeAutorizacion } from '@/features/identidad/session/navegacionDeSesion'
import { fecha } from '@/shared/format/fecha'
import type { FichaDelCaso } from '../api/fichaApi'

/** Lo que frena al caso, arriba de todo: que esté complicado, anulado o esperando la anulación. */
export function SituacionDelCaso({ caso }: { caso: FichaDelCaso }) {
  const { complicado, complicado_motivo, anulacion } = caso
  return (
    <>
      {complicado ? (
        <section className="casos-falta" aria-label="Caso complicado">
          <p>
            <strong>Caso complicado: no se puede desarmar.</strong> {complicado_motivo}
          </p>
        </section>
      ) : null}
      {anulacion === null ? null : (
        <section className="casos-falta" aria-label="Anulación">
          <p>
            <strong>
              {anulacion.anulado_at === null
                ? 'La anulación está pedida y espera autorización.'
                : `Anulado el ${fecha(anulacion.anulado_at)}.`}
            </strong>{' '}
            {anulacion.motivo === null ? null : `Motivo: ${anulacion.motivo}`}{' '}
            {anulacion.pedido === null ? null : (
              <Link to={rutaDeAutorizacion(anulacion.pedido)}>Ver el pedido</Link>
            )}
          </p>
        </section>
      )}
    </>
  )
}
