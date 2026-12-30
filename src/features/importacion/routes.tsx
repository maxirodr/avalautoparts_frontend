import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { PERMISO_IMPORTACION } from './rutasDeImportacion'

/** La herramienta de importación: todo con un solo permiso, el del Administrador del sistema. */
export const importacionAppRoutes: RouteObject[] = [
  {
    path: 'importacion',
    lazy: async () => {
      const { ImportacionLayout } = await import('./ImportacionLayout')
      return {
        Component: () => (
          <RequirePermission permission={PERMISO_IMPORTACION}>
            <ImportacionLayout />
          </RequirePermission>
        ),
      }
    },
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import('./subir/SubirPlanillaPage')).SubirPlanillaPage,
        }),
      },
      {
        path: 'corridas',
        lazy: async () => ({ Component: (await import('./registro/RegistroPage')).RegistroPage }),
      },
      {
        path: 'corridas/:uuid',
        lazy: async () => ({
          Component: (await import('./vista/VistaPreviaPage')).VistaPreviaPage,
        }),
      },
      {
        path: 'ventas',
        lazy: async () => ({
          Component: (await import('./ventas/VentasPendientesPage')).VentasPendientesPage,
        }),
      },
      {
        path: 'rp',
        lazy: async () => ({ Component: (await import('./rp/DiaDelCambioPage')).DiaDelCambioPage }),
      },
    ],
  },
]
