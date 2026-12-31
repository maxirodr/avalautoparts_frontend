import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { PERMISOS_QUE_VEN_EQUIVALENCIAS } from './permisosDeEquivalencias'

/** Los códigos de equivalencia entre modelos (§6.5), cargados a demanda. */
export const equivalenciasRoutes: RouteObject[] = [
  {
    path: 'stock/equivalencias',
    lazy: async () => {
      const { EquivalenciasPage } = await import('./EquivalenciasPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_EQUIVALENCIAS}>
            <EquivalenciasPage />
          </RequirePermission>
        ),
      }
    },
  },
]
