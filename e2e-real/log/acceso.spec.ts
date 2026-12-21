import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Logística'],
  sinPermiso: SIN_PERMISO,
})
