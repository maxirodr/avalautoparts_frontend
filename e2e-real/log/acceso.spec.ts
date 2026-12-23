import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Consulta de stock',
  accesos: ['Consulta de stock', 'Piezas sugeridas'],
  menu: ['Inicio', 'Cambiar de lugar', 'Stock', 'Piezas sugeridas', 'Depósitos'],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('cambiar-de-lugar', 'stock', 'stock/piezas-sugeridas', 'stock/depositos'),
  ],
})
