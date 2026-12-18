import { Outlet } from 'react-router'
import './appLayout.css'

/** Estructura mínima (Sprint 0). La navegación por permisos llega con el módulo Identidad. */
export function AppLayout() {
  return (
    <div className="app-layout">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <main id="contenido" className="app-layout__main">
        <Outlet />
      </main>
    </div>
  )
}
