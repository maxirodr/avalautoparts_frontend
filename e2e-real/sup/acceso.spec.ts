import { ordenesSalvo, probarAccesoDelRol, predioYStockSalvo } from '../support/accesoDelRol'
import { ROLES } from '../support/roles'

probarAccesoDelRol(ROLES.sup, {
  abre: 'El predio hoy',
  accesos: ['Ocupación del predio', 'Bajas en trámite', 'Consulta de stock', 'Órdenes de desarme'],
  menu: [
    'Inicio',
    'Casos',
    'Circuito del 08',
    'Logística',
    'Predio',
    'Zonas y sectores',
    'Recepciones del día',
    'Stock',
    'Faltantes',
    'Estanterías',
    'Consultas al buscador',
    'Órdenes de desarme',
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
    ...ordenesSalvo('ordenes', 'ordenes/consultas'),
    ...predioYStockSalvo(
      'predio',
      'predio/zonas',
      'recepciones',
      'stock',
      'stock/depositos',
      'stock/faltantes',
    ),
  ],
})
