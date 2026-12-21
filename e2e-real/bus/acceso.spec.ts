import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.bus, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Stock', 'Piezas sugeridas'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('stock', 'stock/piezas-sugeridas')],
})
