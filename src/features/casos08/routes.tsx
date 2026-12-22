import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { PERMISOS_QUE_ABREN_EL_08 } from './permisosDeCasos08'

export const casos08Routes: RouteObject[] = [
  {
    path: 'circuito-del-08',
    lazy: async () => {
      const { Casos08Page } = await import('./Casos08Page')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_ABREN_EL_08}>
            <Casos08Page />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'circuito-del-08/:uuid',
    lazy: async () => {
      const { ExpedientePage } = await import('./ExpedientePage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_ABREN_EL_08}>
            <ExpedientePage />
          </RequirePermission>
        ),
      }
    },
  },
]
