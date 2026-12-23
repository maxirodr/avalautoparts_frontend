import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Logística',
  accesos: ['Logística de vehículos'],
  menu: ['Inicio', 'Logística', 'Cambiar de lugar', 'Depósitos'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('cambiar-de-lugar', 'stock/depositos')],
})
