import {
  ordenesSalvo,
  probarAccesoDelRol,
  SIN_PERMISO,
  SIN_TRAMITES,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

// H-LOG-01: lo que hace todos los días en la E1, con lo que ubica y mueve en el predio y el depósito.
probarAccesoDelRol(ROLES.log, {
  historias: { entra: 'H-LOG-01' },
  abre: 'Logística',
  accesos: ['Logística de vehículos', 'Obleas para pegar', 'Consulta de stock', 'Piezas sugeridas'],
  menu: [
    'Inicio',
    'Logística',
    'Cambiar de lugar',
    'Stock',
    'Piezas sugeridas',
    'Depósito',
    'Movimientos',
    'Estanterías',
    'Obleas para pegar',
  ],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo(
      'cambiar-de-lugar',
      'stock',
      'stock/piezas-sugeridas',
      'stock/depositos',
      'stock/deposito',
      'stock/movimientos',
    ),
    ...SIN_TRAMITES,
    ...ordenesSalvo(),
  ],
})
