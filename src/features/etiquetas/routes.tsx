import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'

export const etiquetasRoutes: RouteObject[] = [
  {
    path: 'palabras-de-los-estados',
    lazy: async () => {
      const { PalabrasDeLosEstadosPage } = await import('./PalabrasDeLosEstadosPage')
      return {
        Component: () => (
          <RequirePermission permission={['parametros.editar', 'identidad.consultar']}>
            <PalabrasDeLosEstadosPage />
          </RequirePermission>
        ),
      }
    },
  },
]
