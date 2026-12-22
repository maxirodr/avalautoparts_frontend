import type { Permission } from '@/app/permissions/permission'
import {
  PERMISOS_QUE_VEN_EL_CATALOGO,
  PERMISOS_QUE_VEN_OBLEAS,
  PERMISOS_QUE_VEN_TRAMITES,
} from '@/features/tramites/permisosDeTramites'

/** Lo que hace falta saber de la persona para armar su menú. */
export interface NavAccess {
  permissions: ReadonlySet<Permission>
  /** Administra a otras personas, por casillero o por área (lo dice el servidor). */
  administraPersonas: boolean
}

export interface NavEntry {
  to: string
  label: string
  isVisible: (access: NavAccess) => boolean
}

const siempre = () => true
const con =
  (...alguno: readonly Permission[]) =>
  ({ permissions }: NavAccess) =>
    alguno.some((permission) => permissions.has(permission))

/** El menú principal. Cada módulo suma su entrada con el permiso que la habilita. */
export const NAV_ENTRIES: readonly NavEntry[] = [
  { to: '/', label: 'Inicio', isVisible: siempre },
  { to: '/tramites', label: 'Trámites', isVisible: con(...PERMISOS_QUE_VEN_TRAMITES) },
  {
    to: '/tramites/pedir-urgente',
    label: 'Pedir urgente',
    isVisible: con('tramites.pedir_urgente'),
  },
  { to: '/obleas', label: 'Obleas', isVisible: con(...PERMISOS_QUE_VEN_OBLEAS) },
  { to: '/obleas/para-pegar', label: 'Obleas para pegar', isVisible: con('stock.pegar_oblea') },
  {
    to: '/catalogo-de-piezas',
    label: 'Catálogo',
    isVisible: con(...PERMISOS_QUE_VEN_EL_CATALOGO),
  },
  { to: '/usuarios', label: 'Usuarios', isVisible: (access) => access.administraPersonas },
  { to: '/permisos', label: 'Permisos', isVisible: con('identidad.roles') },
  { to: '/horarios-de-acceso', label: 'Horarios', isVisible: con('identidad.franjas') },
  { to: '/actividad', label: 'Actividad', isVisible: con('identidad.ver_actividad') },
  { to: '/textos-de-los-avisos', label: 'Textos de avisos', isVisible: con('parametros.editar') },
]

/** Solo las entradas que el usuario puede usar: nunca se muestra un acceso que lleva a "sin permiso". */
export function visibleNavEntries(access: NavAccess | null): readonly NavEntry[] {
  return access === null ? [] : NAV_ENTRIES.filter((entry) => entry.isVisible(access))
}
