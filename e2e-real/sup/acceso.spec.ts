import { probarAccesoDelRol } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  menu: ['Inicio', 'Actividad'],
  sinPermiso: ['usuarios', 'permisos', 'textos-de-los-avisos'],
})
