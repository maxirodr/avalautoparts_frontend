import type { FichaDelCaso } from '../api/fichaApi'

export function LoQueFalta({ faltantes }: { faltantes: FichaDelCaso['documentos_faltantes'] }) {
  if (faltantes.length === 0) {
    return <p className="casos-completo">Están todos los documentos que lleva este caso.</p>
  }
  return (
    <section className="casos-falta" aria-label="Lo que falta">
      <h2 className="casos-subtitulo">Falta para poder cerrar el caso</h2>
      <ul>
        {faltantes.map(({ codigo, nombre }) => (
          <li key={codigo}>{nombre}</li>
        ))}
      </ul>
    </section>
  )
}
