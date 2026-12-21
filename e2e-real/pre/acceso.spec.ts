import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.pre, {
  abre: 'Mi día',
  accesos: [],
  menu: ['Inicio', 'Recepción', 'Cambiar de lugar', 'Piezas sugeridas'],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('recepcion', 'cambiar-de-lugar', 'stock/piezas-sugeridas'),
  ],
})
