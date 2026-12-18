import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { LoginPage } from './pages/LoginPage'
import { OlvideContrasenaPage } from './pages/OlvideContrasenaPage'
import { RecuperarContrasenaPage } from './pages/RecuperarContrasenaPage'

/** Pantallas sin sesión. El login va en el bundle principal: es lo primero que se abre. */
export const identidadPublicRoutes: RouteObject[] = [
  { path: 'entrar', element: <LoginPage /> },
  { path: 'olvide-mi-contrasena', element: <OlvideContrasenaPage /> },
  { path: 'recuperar-contrasena', element: <RecuperarContrasenaPage /> },
]

/** Pantallas con sesión, cargadas a demanda. */
export const identidadAppRoutes: RouteObject[] = [
  {
    path: 'mi-cuenta',
    lazy: async () => ({ Component: (await import('./pages/MiCuentaPage')).MiCuentaPage }),
  },
  {
    path: 'permisos',
    lazy: async () => {
      const { MatrizPage } = await import('./matriz/MatrizPage')
      return {
        Component: () => (
          <RequirePermission permission="identidad.roles">
            <MatrizPage />
          </RequirePermission>
        ),
      }
    },
  },
]
