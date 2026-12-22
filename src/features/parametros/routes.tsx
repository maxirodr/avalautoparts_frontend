import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'

export const parametrosRoutes: RouteObject[] = [
  {
    path: 'parametros',
    lazy: async () => {
      const { ParametrosPage } = await import('./ParametrosPage')
      return {
        Component: () => (
          <RequirePermission permission={['parametros.editar', 'identidad.consultar']}>
            <ParametrosPage />
          </RequirePermission>
        ),
      }
    },
  },
]
