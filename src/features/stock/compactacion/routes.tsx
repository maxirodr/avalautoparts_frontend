import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import {
  PERMISOS_QUE_VEN_CANDIDATOS,
  PERMISOS_QUE_VEN_COMPACTACION,
} from './permisosDeCompactacion'

/** La compactación: la lista la abre también quien solo registra el retiro; el detalle, quien marca o autoriza. */
export const compactacionRoutes: RouteObject[] = [
  {
    path: 'stock/compactacion',
    lazy: async () => {
      const { CompactacionPage } = await import('./CompactacionPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_COMPACTACION}>
            <CompactacionPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'stock/compactacion/vehiculos/:caso',
    lazy: async () => {
      const { VehiculoACompactarPage } = await import('./VehiculoACompactarPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_CANDIDATOS}>
            <VehiculoACompactarPage />
          </RequirePermission>
        ),
      }
    },
  },
]
