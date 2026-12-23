import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.bus, {
  abre: 'Consulta de stock',
  accesos: ['Consulta de stock', 'Piezas sugeridas'],
  menu: ['Inicio', 'Stock', 'Piezas sugeridas'],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('stock', 'stock/piezas-sugeridas')],
  historias: { entra: 'H-BUS-10' },
})
