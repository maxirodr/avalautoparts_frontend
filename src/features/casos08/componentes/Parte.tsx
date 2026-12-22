import { useId, type ReactNode } from 'react'

interface ParteProps {
  titulo: string
  /** Los botones de lo que se puede registrar en esta parte. */
  acciones?: ReactNode
  children: ReactNode
}

/** Una parte del expediente, con lo que se registra ahí. */
export function Parte({ titulo, acciones, children }: ParteProps) {
  const id = useId()
  return (
    <section className="casos-parte" aria-labelledby={id}>
      <h2 id={id} className="casos-subtitulo">
        {titulo}
      </h2>
      {children}
      {acciones === undefined || acciones === null ? null : (
        <div className="screen__actions">{acciones}</div>
      )}
    </section>
  )
}
