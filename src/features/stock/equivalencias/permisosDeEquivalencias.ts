import type { Permission } from '@/app/permissions/permission'

/** La tabla queda a la vista de quien consulta el stock; armarla es de quien tiene su casillero. */
export const PERMISOS_QUE_VEN_EQUIVALENCIAS: readonly Permission[] = [
  'stock.consultar',
  'stock.consultar_todo',
  'stock.equivalencias',
]

export const PERMISO_DE_ARMAR_EQUIVALENCIAS: Permission = 'stock.equivalencias'
