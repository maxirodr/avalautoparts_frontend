import type { Permission } from '@/app/permissions/permission'
import { PERMISOS_DE_LOGISTICA, PERMISOS_QUE_ABREN_CASOS } from '@/features/casos/permisosDeCasos'
import { PERMISOS_QUE_ABREN_EL_08 } from '@/features/casos08/permisosDeCasos08'
import {
  PERMISOS_QUE_VEN_EL_CATALOGO,
  PERMISOS_QUE_VEN_OBLEAS,
  PERMISOS_QUE_VEN_TRAMITES,
} from '@/features/tramites/permisosDeTramites'
import {
  RUTA_CAMBIO_DE_LUGAR,
  RUTA_CONFIGURACION,
  RUTA_OCUPACION,
  RUTA_RECEPCION,
  RUTA_RECEPCIONES,
} from '@/features/predio/rutasDePredio'
import {
  RUTA_COMPACTACION,
  RUTA_DEPOSITO,
  RUTA_DEPOSITOS,
  RUTA_EQUIVALENCIAS,
  RUTA_FALTANTES,
  RUTA_MOVIMIENTOS,
  RUTA_STOCK,
  RUTA_SUGERIDAS,
} from '@/features/stock/rutasDeStock'
import { PERMISOS_QUE_VEN_COMPACTACION } from '@/features/stock/compactacion/permisosDeCompactacion'
import { PERMISOS_QUE_VEN_EQUIVALENCIAS } from '@/features/stock/equivalencias/permisosDeEquivalencias'
import { PERMISOS_QUE_VEN_FALTANTES } from '@/features/stock/faltantes/permisosDeFaltantes'
import { PERMISOS_QUE_VEN_REMITOS } from '@/features/stock/movimientos/permisosDeRemitos'
import {
  PERMISOS_DE_MAS_DESARMADOS,
  PERMISOS_DE_MOVIMIENTOS,
  PERMISOS_DEL_TABLERO,
  PERMISOS_DEL_TRABAJO,
  PERMISOS_QUE_VEN_CONSULTAS,
} from '@/features/ordenes/permisosDeOrdenes'
import {
  RUTA_CONSULTAS,
  RUTA_MAS_DESARMADOS,
  RUTA_MOVIMIENTOS_DE_VEHICULOS,
  RUTA_ORDENES,
  RUTA_TRABAJO,
} from '@/features/ordenes/rutasDeOrdenes'
import { PERMISO_IMPORTACION, RUTA_IMPORTACION } from '@/features/importacion/rutasDeImportacion'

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
  (...alguno: readonly Permission[]) =>
  ({ permissions }: NavAccess) =>
    alguno.some((permission) => permissions.has(permission))

/** El menú principal. Cada módulo suma su entrada con el permiso que la habilita. */
export const NAV_ENTRIES: readonly NavEntry[] = [
  { to: '/', label: 'Inicio', isVisible: siempre },
  { to: '/casos', label: 'Casos', isVisible: con(...PERMISOS_QUE_ABREN_CASOS) },
  {
    to: '/circuito-del-08',
    label: 'Circuito del 08',
    isVisible: con(...PERMISOS_QUE_ABREN_EL_08),
  },
  { to: '/logistica', label: 'Logística', isVisible: con(...PERMISOS_DE_LOGISTICA) },
  { to: '/pagos', label: 'Pagos', isVisible: con('casos.ver_costos') },
  { to: '/companias', label: 'Compañías', isVisible: con('casos.companias', 'casos.ver') },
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
    to: RUTA_DEPOSITO,
    label: 'Depósito',
    isVisible: con('stock.deposito', 'stock.pegar_oblea', 'stock.consultar_todo'),
  },
  { to: RUTA_MOVIMIENTOS, label: 'Movimientos', isVisible: con(...PERMISOS_QUE_VEN_REMITOS) },
  { to: RUTA_FALTANTES, label: 'Faltantes', isVisible: con(...PERMISOS_QUE_VEN_FALTANTES) },
  {
    to: RUTA_COMPACTACION,
    label: 'Compactación',
    isVisible: con(...PERMISOS_QUE_VEN_COMPACTACION),
  },
  {
    to: RUTA_EQUIVALENCIAS,
    label: 'Equivalencias',
    isVisible: con(...PERMISOS_QUE_VEN_EQUIVALENCIAS),
  },
  {
    to: RUTA_DEPOSITOS,
    label: 'Estanterías',
    isVisible: con('stock.configurar_deposito', 'stock.deposito', 'stock.consultar_todo'),
  },
  { to: RUTA_TRABAJO, label: 'Mi trabajo de hoy', isVisible: con(...PERMISOS_DEL_TRABAJO) },
  {
    to: RUTA_CONSULTAS,
    label: 'Consultas al buscador',
    isVisible: con(...PERMISOS_QUE_VEN_CONSULTAS),
  },
  { to: RUTA_ORDENES, label: 'Órdenes de desarme', isVisible: con(...PERMISOS_DEL_TABLERO) },
  {
    to: RUTA_MOVIMIENTOS_DE_VEHICULOS,
    label: 'Pedidos a las grúas',
    isVisible: con(...PERMISOS_DE_MOVIMIENTOS),
  },
  {
    to: RUTA_MAS_DESARMADOS,
    label: 'Los más desarmados',
    isVisible: con(...PERMISOS_DE_MAS_DESARMADOS),
  },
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
  {
    to: '/usuarios',
    label: 'Usuarios',
    // También quien solo consulta, aunque su inicio no la traiga entre sus accesos.
    isVisible: (access) =>
      access.administraPersonas ||
      access.accesosDeInicio.has('usuarios') ||
      con('identidad.consultar')(access),
  },
  {
    to: '/permisos',
    label: 'Permisos',
    // Quien administra un área entra al panel sin el casillero (ADR-004 §5): se lo dice su inicio.
    isVisible: (access) =>
      con('identidad.roles', 'identidad.consultar')(access) ||
      access.accesosDeInicio.has('permisos'),
  },
  {
    to: '/horarios-de-acceso',
    label: 'Horarios',
    isVisible: con('identidad.franjas', 'identidad.consultar'),
  },
  { to: '/actividad', label: 'Actividad', isVisible: con('identidad.ver_actividad') },
  {
    to: '/parametros',
    label: 'Parámetros',
    isVisible: con('parametros.editar', 'identidad.consultar'),
  },
  {
    to: '/palabras-de-los-estados',
    label: 'Palabras de los estados',
    isVisible: con('parametros.editar', 'identidad.consultar'),
  },
  {
    to: '/textos-de-los-avisos',
    label: 'Textos de avisos',
    isVisible: con('parametros.editar', 'avisos.consultar'),
  },
  { to: RUTA_IMPORTACION, label: 'Importación', isVisible: con(PERMISO_IMPORTACION) },
]

/** Solo las entradas que el usuario puede usar: nunca se muestra un acceso que lleva a "sin permiso". */
export function visibleNavEntries(access: NavAccess | null): readonly NavEntry[] {
  return access === null ? [] : NAV_ENTRIES.filter((entry) => entry.isVisible(access))
}
