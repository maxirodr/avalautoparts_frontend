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
