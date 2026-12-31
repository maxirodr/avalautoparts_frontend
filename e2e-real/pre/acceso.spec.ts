import {
  ordenesSalvo,
  probarAccesoDelRol,
  SIN_PERMISO,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.pre, {
  abre: 'Recepción',
  accesos: ['Recepción', 'Mi trabajo de hoy', 'Piezas sugeridas'],
  menu: [
    'Inicio',
    'Recepción',
    'Cambiar de lugar',
    'Piezas sugeridas',
    'Compactación',
    'Mi trabajo de hoy',
  ],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo(
      'recepcion',
      'cambiar-de-lugar',
      'stock/piezas-sugeridas',
      'stock/compactacion',
    ),
    ...ordenesSalvo('ordenes/trabajo'),
  ],
})
