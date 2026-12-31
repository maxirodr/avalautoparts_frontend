import type { Permission } from '@/app/permissions/permission'

/** Quien resuelve las diferencias y quien solo las mira. Registrarlas se hace desde la ficha de la pieza. */
export const PERMISOS_QUE_VEN_FALTANTES: readonly Permission[] = [
  'stock.resolver_faltante',
  'stock.consultar_todo',
]
