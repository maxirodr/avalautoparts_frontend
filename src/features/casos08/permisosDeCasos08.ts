import type { Permission } from '@/app/permissions/permission'

/** Abren el circuito: quien lo trabaja, quien decide si un vehículo vuelve a la baja y quien ve los costos. */
export const PERMISOS_QUE_ABREN_EL_08: readonly Permission[] = [
  'casos08.gestionar',
  'casos08.decidir_desarme',
  'casos.ver_costos',
]
