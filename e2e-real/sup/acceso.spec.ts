import { probarAccesoDelRol } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'Mi día',
  accesos: ['Registro de actividad'],
  menu: ['Inicio', 'Casos', 'Logística', 'Actividad'],
  sinPermiso: ['usuarios', 'permisos', 'horarios-de-acceso', 'textos-de-los-avisos'],
})
