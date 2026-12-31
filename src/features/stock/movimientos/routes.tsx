import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { PERMISOS_QUE_VEN_REMITOS } from './permisosDeRemitos'

/** El movimiento entre sucursales: la lista de remitos, armar uno y cada remito. */
export const movimientosRoutes: RouteObject[] = [
  {
    path: 'stock/movimientos',
    lazy: async () => {
      const { MovimientosPage } = await import('./MovimientosPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_REMITOS}>
            <MovimientosPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'stock/movimientos/nuevo',
    lazy: async () => {
      const { ArmarRemitoPage } = await import('./ArmarRemitoPage')
      return {
        Component: () => (
          <RequirePermission permission="stock.mover">
            <ArmarRemitoPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'stock/movimientos/:remito',
    lazy: async () => {
      const { RemitoPage } = await import('./RemitoPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_REMITOS}>
            <RemitoPage />
          </RequirePermission>
        ),
      }
    },
  },
]
