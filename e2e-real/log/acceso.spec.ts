import {
  probarAccesoDelRol,
  SIN_PERMISO,
  SIN_TRAMITES,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.log, {
  abre: 'Logística',
  accesos: ['Logística de vehículos', 'Obleas para pegar'],
  menu: ['Inicio', 'Logística', 'Cambiar de lugar', 'Depósitos', 'Obleas para pegar'],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('cambiar-de-lugar', 'stock/depositos'),
    ...SIN_TRAMITES,
  ],
})
