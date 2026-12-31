import type { Permission } from '@/app/permissions/permission'

/** Quien pregunta, quien responde y quien las mira todas. */
export const PERMISOS_QUE_VEN_CONSULTAS: readonly Permission[] = [
  'ordenes.consultar',
  'ordenes.responder_consulta',
  'ordenes.ver_todas',
]

/** El buscador y el desarmador: la misma pantalla, cada uno con lo que le toca. */
export const PERMISOS_DEL_TRABAJO: readonly Permission[] = [
  'ordenes.trabajar',
  'ordenes.responder_consulta',
]

/** El tablero es uno solo: cada vendedor ve las suyas y el supervisor todas. */
export const PERMISOS_DEL_TABLERO: readonly Permission[] = [
  'ordenes.ver_propias',
  'ordenes.ver_todas',
]

/** Desde la pieza se pide el desarme o se consulta al buscador. */
export const PERMISOS_DEL_PEDIDO: readonly Permission[] = ['ordenes.crear', 'ordenes.consultar']

/**
 * La orden sola: quien la ve en su tablero o la trabaja y quien tiene que resolver una autorización que espera
 * sobre ella (el servidor la abre solo mientras espera). Son los mismos del servidor.
 */
export const PERMISOS_DE_LA_ORDEN: readonly Permission[] = [
  ...PERMISOS_DEL_TABLERO,
  'ordenes.trabajar',
  'ordenes.rechazar',
  'ordenes.autorizar_prioridad',
  'tramites.autorizar_excepcion',
  'stock.aprobar_ajuste',
]

/** Los pedidos a las grúas: quien mueve los vehículos y quien mira todas las órdenes. */
export const PERMISOS_DE_MOVIMIENTOS: readonly Permission[] = [
  'ordenes.mover_vehiculo',
  'ordenes.ver_todas',
]

/** La lista de los más desarmados: quien supervisa y quien organiza los movimientos. */
export const PERMISOS_DE_MAS_DESARMADOS: readonly Permission[] = [
  'ordenes.ver_todas',
  'casos.logistica',
]

/** Lo que la pantalla de logística le pide a las órdenes: cuánto le queda a cada vehículo y sus pedidos a las grúas. */
export const PERMISOS_DE_LOGISTICA_DE_ORDENES: readonly Permission[] = [
  'casos.logistica',
  'casos.mandar_desarmar',
  'ordenes.ver_todas',
]

/** Decide qué vehículo va al desarme de interior. */
export const PERMISO_DE_MANDAR_A_DESARMAR: Permission = 'casos.mandar_desarmar'
