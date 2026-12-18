import { NavLink } from 'react-router'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import { UserMenu } from '@/features/identidad/components/UserMenu'
import { NAV_ENTRIES, visibleNavEntries } from './navigation'
import './appHeader.css'

export function AppHeader() {
  const entries = visibleNavEntries(NAV_ENTRIES, useSessionState())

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
      <UserMenu />
    </header>
  )
}
