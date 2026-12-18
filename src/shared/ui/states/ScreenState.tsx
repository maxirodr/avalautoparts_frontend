import type { ReactNode } from 'react'
import './screenState.css'

interface ScreenStateProps {
  title: string
  description?: string
  action?: ReactNode
  role?: 'status' | 'alert'
}

/** Base visual común de los estados de pantalla (carga, vacío, error, sin permiso). */
export function ScreenState({ title, description, action, role }: ScreenStateProps) {
  return (
    <section
      className="screen-state"
      role={role}
      aria-live={role === 'status' ? 'polite' : undefined}
    >
      <h2 className="screen-state__title">{title}</h2>
      {description === undefined ? null : (
        <p className="screen-state__description">{description}</p>
      )}
      {action ?? null}
    </section>
  )
}
