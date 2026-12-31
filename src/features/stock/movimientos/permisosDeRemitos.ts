import type { Permission } from '@/app/permissions/permission'

/** Quien arma y despacha, quien recibe en destino y quien solo mira. */
export const PERMISOS_QUE_VEN_REMITOS: readonly Permission[] = [
  'stock.mover',
  'stock.recibir_movimiento',
  'stock.consultar_todo',
]
