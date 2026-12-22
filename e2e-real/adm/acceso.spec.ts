import { probarAccesoDelRol, SIN_PERMISO } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Trámites', 'Obleas', 'Catálogo'],
  sinPermiso: [...SIN_PERMISO, 'tramites/pedir-urgente'],
  historias: { noLlega: 'H-ADM-37' },
})
