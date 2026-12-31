import type { ReactNode } from 'react'
import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import type { Permission } from '@/app/permissions/permission'
import {
  PERMISOS_DE_LA_ORDEN,
  PERMISOS_DE_MAS_DESARMADOS,
  PERMISOS_DE_MOVIMIENTOS,
  PERMISOS_DEL_PEDIDO,
  PERMISOS_DEL_TABLERO,
  PERMISOS_DEL_TRABAJO,
  PERMISOS_QUE_VEN_CONSULTAS,
} from './permisosDeOrdenes'

const con = (permisos: readonly Permission[], pantalla: ReactNode) => () => (
  <RequirePermission permission={permisos}>{pantalla}</RequirePermission>
)

/** Las pantallas de consultas y órdenes de desarme (C.5), cargadas a demanda y cada una con su permiso. */
export const ordenesAppRoutes: RouteObject[] = [
  {
    path: 'ordenes',
    lazy: async () => {
      const { TableroPage } = await import('./tablero/TableroPage')
      return { Component: con(PERMISOS_DEL_TABLERO, <TableroPage />) }
    },
  },
  {
    path: 'ordenes/ver/:orden',
    lazy: async () => {
      const { OrdenPage } = await import('./orden/OrdenPage')
      return { Component: con(PERMISOS_DE_LA_ORDEN, <OrdenPage />) }
    },
  },
  {
    path: 'ordenes/movimientos',
    lazy: async () => {
      const { MovimientosPage } = await import('./movimientos/MovimientosPage')
      return { Component: con(PERMISOS_DE_MOVIMIENTOS, <MovimientosPage />) }
    },
  },
  {
    path: 'ordenes/mas-desarmados',
    lazy: async () => {
      const { MasDesarmadosPage } = await import('./desarmados/MasDesarmadosPage')
      return { Component: con(PERMISOS_DE_MAS_DESARMADOS, <MasDesarmadosPage />) }
    },
  },
  {
    path: 'ordenes/trabajo',
    lazy: async () => {
      const { TrabajoDelDiaPage } = await import('./trabajo/TrabajoDelDiaPage')
      return { Component: con(PERMISOS_DEL_TRABAJO, <TrabajoDelDiaPage />) }
    },
  },
  {
    path: 'ordenes/pedido',
    lazy: async () => {
      const { PedidoPage } = await import('./pedido/PedidoPage')
      return { Component: con(PERMISOS_DEL_PEDIDO, <PedidoPage />) }
    },
  },
  {
    path: 'ordenes/consultas',
    lazy: async () => {
      const { ConsultasPage } = await import('./consultas/ConsultasPage')
      return { Component: con(PERMISOS_QUE_VEN_CONSULTAS, <ConsultasPage />) }
    },
  },
  {
    path: 'ordenes/consultas/:consulta',
    lazy: async () => {
      const { ConsultaPage } = await import('./consultas/ConsultaPage')
      return { Component: con(PERMISOS_QUE_VEN_CONSULTAS, <ConsultaPage />) }
    },
  },
]
