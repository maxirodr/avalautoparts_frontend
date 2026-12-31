import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { PERMISOS_QUE_VEN_FALTANTES } from './permisosDeFaltantes'

/** El control de faltantes: lo abre quien resuelve las diferencias y quien solo las mira. */
export const faltantesRoutes: RouteObject[] = [
  {
    path: 'stock/faltantes',
    lazy: async () => {
      const { FaltantesPage } = await import('./FaltantesPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_FALTANTES}>
            <FaltantesPage />
          </RequirePermission>
        ),
      }
    },
  },
]
