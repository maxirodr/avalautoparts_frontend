import {
  probarAccesoDelRol,
  SIN_PERMISO,
  SIN_TRAMITES,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

// H-LOG-01: lo que hace todos los días en la E1; la ubicación en el depósito llega con Predio/Stock.
probarAccesoDelRol(ROLES.log, {
  historias: { entra: 'H-LOG-01' },
  abre: 'Logística',
  accesos: ['Logística de vehículos', 'Obleas para pegar'],
  menu: ['Inicio', 'Logística', 'Cambiar de lugar', 'Depósitos', 'Obleas para pegar'],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('cambiar-de-lugar', 'stock/depositos'),
    ...SIN_TRAMITES,
  ],
})
