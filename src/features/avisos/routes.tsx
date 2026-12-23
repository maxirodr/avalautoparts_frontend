import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'

/** Las pantallas de avisos, cargadas a demanda. La bandeja la tiene cualquiera con sesión. */
export const avisosAppRoutes: RouteObject[] = [
  {
    path: 'avisos',
    lazy: async () => ({ Component: (await import('./pages/BandejaPage')).BandejaPage }),
  },
  {
    path: 'usuarios/avisos-por-correo',
    lazy: async () => {
      const { AvisosPorCorreoPage } = await import('./pages/AvisosPorCorreoPage')
      return {
        Component: () => (
          <RequirePermission permission={['avisos.configurar', 'avisos.consultar']}>
            <AvisosPorCorreoPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'textos-de-los-avisos',
    lazy: async () => {
      const { PlantillasPage } = await import('./pages/PlantillasPage')
      return {
        Component: () => (
          <RequirePermission permission={['parametros.editar', 'avisos.consultar']}>
            <PlantillasPage />
          </RequirePermission>
        ),
      }
    },
  },
]
