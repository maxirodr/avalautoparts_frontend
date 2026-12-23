import {
  probarAccesoDelRol,
  SIN_PERMISO,
  SIN_TRAMITES,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Consulta de stock',
  accesos: ['Obleas para pegar', 'Consulta de stock', 'Piezas sugeridas'],
  menu: [
    'Inicio',
    'Cambiar de lugar',
    'Stock',
    'Piezas sugeridas',
    'Depósitos',
    'Obleas para pegar',
  ],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('cambiar-de-lugar', 'stock', 'stock/piezas-sugeridas', 'stock/depositos'),
    ...SIN_TRAMITES,
  ],
})
