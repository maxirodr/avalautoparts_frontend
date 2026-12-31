import {
  ordenesSalvo,
  probarAccesoDelRol,
  SIN_PERMISO,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.bus, {
  abre: 'Mi trabajo de hoy',
  accesos: ['Mi trabajo de hoy', 'Consulta de stock', 'Piezas sugeridas'],
  menu: [
    'Inicio',
    'Stock',
    'Piezas sugeridas',
    'Equivalencias',
    'Mi trabajo de hoy',
    'Consultas al buscador',
  ],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('stock', 'stock/piezas-sugeridas', 'stock/equivalencias'),
    ...ordenesSalvo('ordenes/trabajo', 'ordenes/consultas'),
  ],
  historias: { entra: 'H-BUS-10' },
})
