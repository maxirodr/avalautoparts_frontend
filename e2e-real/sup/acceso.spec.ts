import { probarAccesoDelRol, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'El predio hoy',
  accesos: ['Ocupación del predio', 'Bajas en trámite', 'Stock de obleas', 'Consulta de stock'],
  menu: [
    'Inicio',
    'Predio',
    'Zonas y sectores',
    'Recepciones del día',
    'Stock',
    'Depósitos',
    'Trámites',
    'Obleas',
    'Actividad',
  ],
  sinPermiso: [
    'usuarios',
    'permisos',
    'horarios-de-acceso',
    'textos-de-los-avisos',
    'catalogo-de-piezas',
    ...predioYStockSalvo('predio', 'predio/zonas', 'recepciones', 'stock', 'stock/depositos'),
  ],
})
