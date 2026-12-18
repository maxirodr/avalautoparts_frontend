import type { Permission, SessionState } from '@/app/permissions/permission'

export interface NavEntry {
  to: string
  label: string
  /** `null` = la ve cualquiera con sesión. */
  permission: Permission | null
}

/** El menú principal. Cada módulo suma su entrada con el permiso que la habilita. */
export const NAV_ENTRIES: readonly NavEntry[] = [
  { to: '/', label: 'Inicio', permission: null },
  { to: '/permisos', label: 'Permisos', permission: 'identidad.roles' },
]

/** Solo las entradas que el usuario puede usar: nunca se muestra un acceso que lleva a "sin permiso". */
export function visibleNavEntries(
  entries: readonly NavEntry[],
  session: SessionState,
): readonly NavEntry[] {
  if (session.status !== 'authenticated') return []
  return entries.filter(
    (entry) => entry.permission === null || session.permissions.has(entry.permission),
  )
}
