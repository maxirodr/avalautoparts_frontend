import type { Permission } from '@/app/permissions/permission'

/**
 * Abren la bandeja y la ficha: también quien decide sobre un caso (autoriza la anulación, marca o
 * levanta la marca de complicado), aunque no tenga el casillero de verlos. Son los mismos del servidor.
 */
export const PERMISOS_QUE_ABREN_CASOS: readonly Permission[] = [
  'casos.ver',
  'casos.autorizar_anulacion',
  'casos.marcar_complicado',
  'casos.levantar_complicado',
]

/** Miran la logística: quien abre los casos (también supervisión, que sigue el trabajo) y quien los mueve. */
export const PERMISOS_DE_LOGISTICA: readonly Permission[] = [
  ...PERMISOS_QUE_ABREN_CASOS,
  'casos.trasladar',
  'casos.logistica',
]

/** Miran las compañías y los transportes: quien los administra y quien ve los casos. Cambiarlos, solo el primero. */
export const PERMISOS_DE_MAESTROS: readonly Permission[] = ['casos.companias', 'casos.ver']
