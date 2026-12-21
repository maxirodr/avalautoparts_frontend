import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Casos'],
  sinPermiso: SIN_PERMISO,
})
