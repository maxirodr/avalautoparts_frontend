import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Casos',
  accesos: ['Casos'],
  menu: ['Inicio', 'Casos', 'Circuito del 08', 'Logística', 'Pagos', 'Compañías'],
  sinPermiso: SIN_PERMISO,
  historias: { noLlega: 'H-ADM-37' },
})
