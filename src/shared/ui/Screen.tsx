import { useId, type ReactNode } from 'react'
import './screen.css'

interface ScreenProps {
  title: string
  lead?: string
  actions?: ReactNode
  /** Filtro del costado (`SideFilter`); en el celular queda arriba. */
  side?: ReactNode
  foot?: string
  children: ReactNode
}

/** El armazón común de las pantallas: título, bajada, acciones, costado y pie. */
export function Screen({ title, lead, actions, side, foot, children }: ScreenProps) {
  const titleId = useId()
  return (
    <section className="screen" aria-labelledby={titleId}>
      <header className="screen__header">
        <h1 id={titleId}>{title}</h1>
        {lead === undefined ? null : <p className="screen__lead">{lead}</p>}
        {actions === undefined ? null : <div className="screen__actions">{actions}</div>}
      </header>
      {side === undefined ? (
        <div className="screen__main">{children}</div>
      ) : (
        <div className="screen__body">
          {side}
          <div className="screen__main">{children}</div>
        </div>
      )}
      {foot === undefined ? null : <p className="screen__foot">{foot}</p>}
    </section>
  )
}
