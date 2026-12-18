import { render, screen } from '@testing-library/react'
import { PermissionsContext } from '@/app/permissions/PermissionsContext'
import type { Permission, SessionState } from '@/app/permissions/permission'
import { RequirePermission } from './RequirePermission'

function renderGuard(session: SessionState) {
  return render(
    <PermissionsContext value={session}>
      <RequirePermission permission="casos.ver">
        <p>Contenido protegido</p>
      </RequirePermission>
    </PermissionsContext>,
  )
}

function authenticatedWith(...permissions: Permission[]): SessionState {
  return { status: 'authenticated', permissions: new Set(permissions) }
}

describe('RequirePermission', () => {
  it('muestra el contenido cuando el usuario tiene el permiso', () => {
    renderGuard(authenticatedWith('casos.ver', 'stock.ver'))

    expect(screen.getByText('Contenido protegido')).toBeInTheDocument()
  })

  it('muestra "sin permiso" cuando el usuario no tiene el permiso', () => {
    renderGuard(authenticatedWith('stock.ver'))

    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /no tenés permiso/i })).toBeInTheDocument()
  })

  it('pide iniciar sesión cuando no hay sesión', () => {
    renderGuard({ status: 'anonymous' })

    expect(screen.queryByText('Contenido protegido')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /tu sesión no está activa/i })).toBeInTheDocument()
  })

  it('muestra carga mientras se resuelve la sesión', () => {
    renderGuard({ status: 'loading' })

    expect(screen.getByRole('status')).toHaveTextContent(/cargando/i)
  })
})
