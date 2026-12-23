import type { Permission } from '@/app/permissions/permission'

/** Con uno alcanza. Son los mismos que pide el servidor para cada consulta. */
/** El perfil de solo lectura ve todo (seguridad.md §2) con su casillero de lectura. */
const SOLO_MIRA: Permission = 'tramites.consultar'
/** Supervisión sigue el trabajo sin las compras de obleas (dudas.md DN-49). */
const SIGUE: Permission = 'tramites.seguir'

export const PERMISOS_QUE_VEN_TRAMITES: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.finalizar',
  'tramites.importar',
  SIGUE,
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_PLANILLAS: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.importar',
  'stock.pegar_oblea',
  SIGUE,
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_OBLEAS: readonly Permission[] = [
  'tramites.obleas',
  SIGUE,
  SOLO_MIRA,
]
/** Las compras son la parte económica: no las sigue Supervisión. */
export const PERMISOS_QUE_VEN_LAS_COMPRAS: readonly Permission[] = ['tramites.obleas', SOLO_MIRA]
export const PERMISOS_QUE_VEN_PARA_PEGAR: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.obleas',
  'stock.pegar_oblea',
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_LA_LISTA: readonly Permission[] = ['tramites.gestionar', SOLO_MIRA]
export const PERMISOS_QUE_VEN_LA_PLANILLA: readonly Permission[] = ['tramites.importar', SOLO_MIRA]
export const PERMISOS_QUE_VEN_EL_CATALOGO: readonly Permission[] = ['tramites.catalogo', SOLO_MIRA]
