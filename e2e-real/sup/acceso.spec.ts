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
    'Equivalencias',
    'Estanterías',
    'Consultas al buscador',
    'Órdenes de desarme',
    'Pedidos a las grúas',
    'Los más desarmados',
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
    ...ordenesSalvo(
      'ordenes',
      'ordenes/consultas',
      'ordenes/movimientos',
      'ordenes/mas-desarmados',
    ),
    ...predioYStockSalvo(
      'predio',
      'predio/zonas',
      'recepciones',
      'stock',
      'stock/depositos',
      'stock/faltantes',
      'stock/equivalencias',
    ),
  ],
})
