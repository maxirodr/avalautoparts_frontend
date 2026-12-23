import { probarAccesoDelRol, SIN_PERMISO, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.adm, {
  abre: 'Casos',
  accesos: ['Casos'],
  menu: [
    'Inicio',
    'Casos',
    'Circuito del 08',
    'Logística',
    'Pagos',
    'Compañías',
    'Recepciones del día',
  ],
  sinPermiso: [...SIN_PERMISO, ...predioYStockSalvo('recepciones')],
  historias: { noLlega: 'H-ADM-37' },
})
