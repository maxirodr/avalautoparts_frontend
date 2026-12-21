import { probarAccesoDelRol } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'Mi día',
  accesos: ['Registro de actividad'],
  menu: ['Inicio', 'Trámites', 'Obleas', 'Actividad'],
  sinPermiso: [
    'usuarios',
    'permisos',
    'horarios-de-acceso',
    'textos-de-los-avisos',
    'catalogo-de-piezas',
  ],
})
