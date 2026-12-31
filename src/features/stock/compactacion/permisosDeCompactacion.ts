import type { Permission } from '@/app/permissions/permission'

/** Marca un vehículo listo para compactar. */
export const PERMISO_DE_COMPACTAR: Permission = 'stock.compactar'

/** Ven los candidatos y el detalle: quien marca y quien autoriza. Son los mismos del servidor. */
export const PERMISOS_QUE_VEN_CANDIDATOS: readonly Permission[] = [
  'stock.compactar',
  'stock.autorizar_compactacion',
]

/** Registran que se llevaron el vehículo: quien lo mueve en el predio y quien lo marcó. */
export const PERMISOS_DE_RETIRO: readonly Permission[] = [
  'predio.cambiar_ubicacion',
  'stock.compactar',
]

/** Abren la pantalla: los de arriba; quien solo retira ve lo marcado, no los candidatos. */
export const PERMISOS_QUE_VEN_COMPACTACION: readonly Permission[] = [
  ...PERMISOS_QUE_VEN_CANDIDATOS,
  'predio.cambiar_ubicacion',
]
