import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Casos', 'Logística', 'Compañías'],
  sinPermiso: SIN_PERMISO,
})
