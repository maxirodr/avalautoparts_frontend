import type { Unidad } from './compactacionApi'

/** Lo que el servidor encontró pendiente, con sus palabras: con eso, marcar pide la autorización de un superior. */
export function Pendientes({ controles }: Pick<Unidad, 'controles'>) {
  if (!controles.pide_autorizacion && controles.pendientes.length === 0) return null
  return (
    <div className="compactacion__pendientes" role="group" aria-label="Lo que tiene pendiente">
      <ul>
        {controles.pendientes.map((pendiente) => (
          <li key={pendiente}>{pendiente}</li>
        ))}
      </ul>
      {controles.pide_autorizacion ? (
        <p>Con esto pendiente, marcarlo pide la autorización de un superior.</p>
      ) : null}
    </div>
  )
}
