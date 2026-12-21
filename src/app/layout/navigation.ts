import type { Permission } from '@/app/permissions/permission'
import {
  RUTA_CAMBIO_DE_LUGAR,
  RUTA_CONFIGURACION,
  RUTA_OCUPACION,
  RUTA_RECEPCION,
  RUTA_RECEPCIONES,
} from '@/features/predio/rutasDePredio'
import { RUTA_DEPOSITOS, RUTA_STOCK, RUTA_SUGERIDAS } from '@/features/stock/rutasDeStock'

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
  (permission: Permission) =>
  ({ permissions }: NavAccess) =>
    permissions.has(permission)

/** El menú principal. Cada módulo suma su entrada con el permiso que la habilita. */
export const NAV_ENTRIES: readonly NavEntry[] = [
  { to: '/', label: 'Inicio', isVisible: siempre },
  { to: RUTA_RECEPCION, label: 'Recepción', isVisible: con('predio.recibir') },
  {
    to: RUTA_CAMBIO_DE_LUGAR,
    label: 'Cambiar de lugar',
    isVisible: con('predio.cambiar_ubicacion'),
  },
  { to: RUTA_OCUPACION, label: 'Predio', isVisible: con('predio.planificar') },
  { to: RUTA_CONFIGURACION, label: 'Zonas y sectores', isVisible: con('predio.configurar') },
  // Quien planifica la abre desde el predio.
  { to: RUTA_RECEPCIONES, label: 'Recepciones del día', isVisible: con('casos.crear') },
  { to: RUTA_STOCK, label: 'Stock', isVisible: con('stock.consultar') },
  { to: RUTA_SUGERIDAS, label: 'Piezas sugeridas', isVisible: con('stock.confirmar_pieza') },
  {
    to: RUTA_DEPOSITOS,
    label: 'Depósitos',
    isVisible: ({ permissions }) =>
      permissions.has('stock.configurar_deposito') || permissions.has('stock.deposito'),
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
