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
  /** Las pantallas que el servidor le pone en el inicio: incluye las que abre sin casillero. */
  accesosDeInicio: ReadonlySet<string>
}

export interface NavEntry {
  to: string
  label: string
  isVisible: (access: NavAccess) => boolean
}

const siempre = () => true
/** Con varios, alcanza con cualquiera: el que hace la tarea o el que solo la mira. */
const con =
  (...alguno: Permission[]) =>
  ({ permissions }: NavAccess) =>
    alguno.some((permission) => permissions.has(permission))

/** El menú principal. Cada módulo suma su entrada con el permiso que la habilita. */
export const NAV_ENTRIES: readonly NavEntry[] = [
  { to: '/', label: 'Inicio', isVisible: siempre },
  { to: RUTA_RECEPCION, label: 'Recepción', isVisible: con('predio.recibir', 'predio.consultar') },
  {
    to: RUTA_CAMBIO_DE_LUGAR,
    label: 'Cambiar de lugar',
    isVisible: con('predio.cambiar_ubicacion'),
  },
  { to: RUTA_OCUPACION, label: 'Predio', isVisible: con('predio.planificar', 'predio.consultar') },
  {
    to: RUTA_CONFIGURACION,
    label: 'Zonas y sectores',
    isVisible: con('predio.configurar', 'predio.consultar'),
  },
  {
    to: RUTA_RECEPCIONES,
    label: 'Recepciones del día',
    isVisible: con('casos.crear', 'predio.planificar', 'predio.consultar'),
  },
  { to: RUTA_STOCK, label: 'Stock', isVisible: con('stock.consultar') },
  {
    to: RUTA_SUGERIDAS,
    label: 'Piezas sugeridas',
    isVisible: con('stock.confirmar_pieza', 'stock.consultar_todo'),
  },
  {
    to: RUTA_DEPOSITOS,
    label: 'Depósitos',
    isVisible: con('stock.configurar_deposito', 'stock.deposito', 'stock.consultar_todo'),
  },
  {
    to: '/usuarios',
    label: 'Usuarios',
    // También quien solo consulta: su inicio la trae.
    isVisible: (access) => access.administraPersonas || access.accesosDeInicio.has('usuarios'),
  },
  {
    to: '/permisos',
    label: 'Permisos',
    // Quien administra un área entra al panel sin el casillero (ADR-004 §5): se lo dice su inicio.
    isVisible: (access) => con('identidad.roles')(access) || access.accesosDeInicio.has('permisos'),
  },
  { to: '/horarios-de-acceso', label: 'Horarios', isVisible: con('identidad.franjas') },
  { to: '/actividad', label: 'Actividad', isVisible: con('identidad.ver_actividad') },
  { to: '/textos-de-los-avisos', label: 'Textos de avisos', isVisible: con('parametros.editar') },
]

/** Solo las entradas que el usuario puede usar: nunca se muestra un acceso que lleva a "sin permiso". */
export function visibleNavEntries(access: NavAccess | null): readonly NavEntry[] {
  return access === null ? [] : NAV_ENTRIES.filter((entry) => entry.isVisible(access))
}
