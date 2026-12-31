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
