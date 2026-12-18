import type { ReactNode } from 'react'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import type { Permission } from '@/app/permissions/permission'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { NoPermissionState } from '@/shared/ui/states/NoPermissionState'
import { SessionRequiredState } from '@/shared/ui/states/SessionRequiredState'

interface RequirePermissionProps {
  permission: Permission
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
      return session.permissions.has(permission) ? children : <NoPermissionState />
  }
}
