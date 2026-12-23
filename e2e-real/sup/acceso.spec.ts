import { probarAccesoDelRol, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'El predio hoy',
  accesos: ['Ocupación del predio', 'Bajas en trámite', 'Stock de obleas', 'Registro de actividad'],
  menu: [
    'Inicio',
    'Casos',
    'Circuito del 08',
    'Logística',
    'Predio',
    'Zonas y sectores',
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
    ...predioYStockSalvo('predio', 'predio/zonas', 'recepciones', 'stock/depositos'),
  ],
})
