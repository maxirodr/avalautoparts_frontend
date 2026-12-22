import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Logística',
  accesos: ['Logística de vehículos'],
  menu: ['Inicio', 'Logística'],
  sinPermiso: SIN_PERMISO,
})
