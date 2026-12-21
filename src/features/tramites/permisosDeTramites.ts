import type { Permission } from '@/app/permissions/permission'

/** Con uno alcanza. Son los mismos que pide el servidor para cada consulta. */
export const PERMISOS_QUE_VEN_TRAMITES: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.finalizar',
  'tramites.importar',
  'tramites.autorizar_excepcion',
]
export const PERMISOS_QUE_VEN_PLANILLAS: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.importar',
  'tramites.autorizar_excepcion',
  'stock.pegar_oblea',
]
export const PERMISOS_QUE_VEN_OBLEAS: readonly Permission[] = [
  'tramites.obleas',
  'tramites.autorizar_excepcion',
]
export const PERMISOS_QUE_VEN_PARA_PEGAR: readonly Permission[] = [
  'tramites.gestionar',
  'tramites.obleas',
  'stock.pegar_oblea',
]
