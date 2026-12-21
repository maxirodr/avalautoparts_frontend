import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.bus, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio'],
  sinPermiso: SIN_PERMISO,
})
