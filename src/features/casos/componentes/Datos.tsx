import type { ReactNode } from 'react'

/** Datos con su rótulo; lo que no está cargado se dice, no se deja en blanco. */
export function Datos({ items }: { items: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="casos-datos">
      {items.map(([rotulo, valor]) => (
        <div key={rotulo}>
          <dt>{rotulo}</dt>
          <dd>{valor === null || valor === undefined || valor === '' ? 'Sin cargar' : valor}</dd>
        </div>
      ))}
    </dl>
  )
}
