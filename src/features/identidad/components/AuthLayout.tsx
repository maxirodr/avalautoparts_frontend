import type { ReactNode } from 'react'
import './authLayout.css'

interface AuthLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
}

/** Marco de las pantallas sin sesión (entrar, recuperar la contraseña). En el celular, a pantalla completa. */
export function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="auth">
      <div className="auth__card">
        <aside className="auth__brand">
          <p className="auth__logo">
            AVAL <span className="auth__dot">·</span> SISTEMA
          </p>
          <p className="auth__tagline">
            Gestión y trazabilidad del desarmadero.
            <br />
            Un vehículo, un RP, y todo lo que sale de él.
          </p>
          <p className="auth__footnote">Cada persona ve solo lo que su rol le habilita.</p>
        </aside>
        <main className="auth__panel">
          <h1 className="auth__title">{title}</h1>
          {subtitle === undefined ? null : <p className="auth__subtitle">{subtitle}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
