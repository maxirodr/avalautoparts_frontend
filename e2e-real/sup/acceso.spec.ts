import { probarAccesoDelRol, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'Mi día',
  accesos: ['Registro de actividad'],
  menu: ['Inicio', 'Predio', 'Zonas y sectores', 'Depósitos', 'Actividad'],
  sinPermiso: [
    'usuarios',
    'permisos',
    'horarios-de-acceso',
    'textos-de-los-avisos',
    ...predioYStockSalvo('predio', 'predio/zonas', 'recepciones', 'stock/depositos'),
  ],
})
