import { createBrowserRouter } from 'react-router'
import { avisosAppRoutes } from '@/features/avisos/routes'
import { casosAppRoutes } from '@/features/casos/routes'
import { casos08Routes } from '@/features/casos08/routes'
import { etiquetasRoutes } from '@/features/etiquetas/routes'
import { parametrosRoutes } from '@/features/parametros/routes'
import { enviosAppRoutes } from '@/features/envios/routes'
import { identidadAppRoutes, identidadPublicRoutes } from '@/features/identidad/routes'
import { InicioPage } from '@/features/identidad/inicio/InicioPage'
import { importacionAppRoutes } from '@/features/importacion/routes'
import { RequireSession } from '@/features/identidad/session/RequireSession'
import { ordenesAppRoutes } from '@/features/ordenes/routes'
import { predioAppRoutes } from '@/features/predio/routes'
import { stockAppRoutes } from '@/features/stock/routes'
import { tramitesAppRoutes } from '@/features/tramites/routes'
import { AppLayout } from '@/shared/layout/AppLayout'
import { AppHeader } from './layout/AppHeader'
import { NotFoundPage } from './routes/NotFoundPage'
import { RouteErrorBoundary } from './routes/RouteErrorBoundary'

/**
 * Cada feature suma sus rutas acá con `lazy` (code splitting por módulo) y envuelve
 * cada pantalla en <RequirePermission permission="modulo.accion">. Todas las rutas son
 * relativas al `basename`: la app se sirve bajo una subcarpeta (BASE_URL).
 */
export const router = createBrowserRouter(
  [
    {
      errorElement: <RouteErrorBoundary />,
      children: [
        ...identidadPublicRoutes,
        {
          element: (
            <RequireSession>
              <AppLayout header={<AppHeader />} />
            </RequireSession>
          ),
          children: [
            { index: true, element: <InicioPage /> },
            ...avisosAppRoutes,
            ...casosAppRoutes,
            ...casos08Routes,
            ...parametrosRoutes,
            ...etiquetasRoutes,
            ...enviosAppRoutes,
            ...predioAppRoutes,
            ...stockAppRoutes,
            ...ordenesAppRoutes,
            ...identidadAppRoutes,
            ...importacionAppRoutes,
            ...tramitesAppRoutes,
            { path: '*', element: <NotFoundPage /> },
          ],
        },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL },
)
