import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Cambiar de lugar', 'Depósitos'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('cambiar-de-lugar', 'stock/depositos')],
})
