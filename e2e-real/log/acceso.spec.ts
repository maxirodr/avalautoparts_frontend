import { probarAccesoDelRol, SIN_PERMISO, SIN_TRAMITES } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Obleas para pegar'],
  sinPermiso: [...SIN_PERMISO, ...SIN_TRAMITES],
})
