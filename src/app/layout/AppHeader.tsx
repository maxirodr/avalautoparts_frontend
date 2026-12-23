import { NavLink } from 'react-router'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import { Campana } from '@/features/avisos/components/Campana'
import { AvisoSinEnviar } from '@/features/envios/AvisoSinEnviar'
import { UserMenu } from '@/features/identidad/components/UserMenu'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { visibleNavEntries } from './navigation'
import './appHeader.css'

export function AppHeader() {
  const session = useSessionState()
  const perfil = usePerfil()
  const entries = visibleNavEntries(
    session.status === 'authenticated'
      ? {
          permissions: session.permissions,
          administraPersonas: perfil?.administra_personas === true,
        }
      : null,
  )

  return (
    <header className="app-header">
      <p className="app-header__brand">
        AVAL <span className="app-header__dot">·</span> SISTEMA
      </p>
      <nav className="app-header__nav" aria-label="Principal">
        <ul>
          {entries.map((entry) => (
            <li key={entry.to}>
              <NavLink to={entry.to} end={entry.to === '/'} className="app-header__link">
                {entry.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <AvisoSinEnviar />
      <Campana />
      <UserMenu />
    </header>
  )
}
