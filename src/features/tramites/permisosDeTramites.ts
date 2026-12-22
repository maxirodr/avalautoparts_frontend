import type { Permission } from '@/app/permissions/permission'

/** Con uno alcanza. Son los mismos que pide el servidor para cada consulta. */
/** El perfil de solo lectura ve todo (seguridad.md §2) con el casillero de lectura del caso. */
const SOLO_MIRA: Permission = 'casos.ver'

export const PERMISOS_QUE_VEN_TRAMITES: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.finalizar',
  'tramites.importar',
  'tramites.autorizar_excepcion',
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_PLANILLAS: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.importar',
  'tramites.autorizar_excepcion',
  'stock.pegar_oblea',
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_OBLEAS: readonly Permission[] = [
  'tramites.obleas',
  'tramites.autorizar_excepcion',
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_PARA_PEGAR: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.obleas',
  'stock.pegar_oblea',
  SOLO_MIRA,
]
export const PERMISOS_QUE_VEN_LA_LISTA: readonly Permission[] = ['tramites.gestionar', SOLO_MIRA]
export const PERMISOS_QUE_VEN_LA_PLANILLA: readonly Permission[] = ['tramites.importar', SOLO_MIRA]
export const PERMISOS_QUE_VEN_EL_CATALOGO: readonly Permission[] = ['tramites.catalogo', SOLO_MIRA]
