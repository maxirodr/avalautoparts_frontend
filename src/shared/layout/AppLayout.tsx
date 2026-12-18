import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import './appLayout.css'

/** Estructura de las pantallas con sesión: barra superior (la arma `app`) y contenido. */
export function AppLayout({ header }: { header?: ReactNode }) {
  return (
    <div className="app-layout">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      {header ?? null}
      <main id="contenido" className="app-layout__main">
        <Outlet />
      </main>
    </div>
  )
}
