import type { ReactNode } from 'react'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import type { Permission } from '@/app/permissions/permission'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { NoPermissionState } from '@/shared/ui/states/NoPermissionState'
import { SessionRequiredState } from '@/shared/ui/states/SessionRequiredState'

interface RequirePermissionProps {
  /** Con varios, alcanza con uno. */
  permission: Permission | readonly Permission[]
  children: ReactNode
}

/** Muestra `children` solo si el usuario autenticado tiene `permission`. Nunca mira roles. */
export function RequirePermission({ permission, children }: RequirePermissionProps) {
  const session = useSessionState()

  switch (session.status) {
    case 'loading':
      return <LoadingState />
    case 'anonymous':
      return <SessionRequiredState />
    case 'authenticated':
      return tieneAlguno(session.permissions, permission) ? children : <NoPermissionState />
  }
}

function tieneAlguno(
  permisos: ReadonlySet<Permission>,
  pedido: Permission | readonly Permission[],
): boolean {
  return typeof pedido === 'string'
    ? permisos.has(pedido)
    : pedido.some((permiso) => permisos.has(permiso))
}
