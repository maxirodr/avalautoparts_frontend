import { createBrowserRouter } from 'react-router'
import { AppLayout } from '@/shared/layout/AppLayout'
import { InicioPage } from './routes/InicioPage'
import { NotFoundPage } from './routes/NotFoundPage'
import { RouteErrorBoundary } from './routes/RouteErrorBoundary'

/**
 * Cada feature suma sus rutas acá con `lazy` (code splitting por módulo) y envuelve
 * cada pantalla en <RequirePermission permission="modulo.accion">.
 */
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <InicioPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
], { basename: import.meta.env.BASE_URL })
