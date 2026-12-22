import { probarAccesoDelRol } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'Mi día',
  accesos: ['Registro de actividad'],
  menu: ['Inicio', 'Casos', 'Circuito del 08', 'Logística', 'Actividad'],
  sinPermiso: ['usuarios', 'permisos', 'horarios-de-acceso', 'textos-de-los-avisos'],
})
