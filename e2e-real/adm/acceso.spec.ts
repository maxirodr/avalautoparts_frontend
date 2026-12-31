import {
  ordenesSalvo,
  probarAccesoDelRol,
  SIN_PERMISO,
  predioYStockSalvo,
} from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Casos',
  accesos: ['Casos', 'Bajas en trámite', 'Stock de obleas', 'Catálogo de piezas'],
  menu: [
    'Inicio',
    'Casos',
    'Circuito del 08',
    'Logística',
    'Pagos',
    'Compañías',
    'Recepciones del día',
    'Trámites',
    'Obleas',
    'Catálogo',
  ],
  sinPermiso: [
    ...SIN_PERMISO,
    ...predioYStockSalvo('recepciones'),
    'tramites/pedir-urgente',
    ...ordenesSalvo(),
  ],
  historias: { noLlega: 'H-ADM-37' },
})
