import { probarAccesoDelRol, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'El predio hoy',
  accesos: ['Ocupación del predio', 'Consulta de stock', 'Registro de actividad'],
  menu: [
    'Inicio',
    'Predio',
    'Zonas y sectores',
    'Recepciones del día',
    'Stock',
    'Depósitos',
    'Actividad',
  ],
  sinPermiso: [
    'usuarios',
    'permisos',
    'horarios-de-acceso',
    'textos-de-los-avisos',
    ...predioYStockSalvo('predio', 'predio/zonas', 'recepciones', 'stock', 'stock/depositos'),
  ],
})
