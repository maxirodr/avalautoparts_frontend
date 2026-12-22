import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Recepciones del día'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('recepciones')],
  historias: { noLlega: 'H-ADM-37' },
})
