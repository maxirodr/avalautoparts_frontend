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
  // Sin <RequirePermission>: también entra quien administra un área sin tener el casillero.
  // Lo decide el servidor, y un 403 se muestra como «sin permiso».
  {
    path: 'usuarios',
    lazy: async () => ({
      Component: (await import('./personas/PersonasPage')).PersonasPage,
    }),
  },
  {
    path: 'usuarios/:uuid',
    lazy: async () => ({
      Component: (await import('./personas/PersonaPage')).PersonaPage,
    }),
  },
  // Los pedidos son de cualquiera con sesión: el servidor manda solo los que le tocan.
  {
    path: 'autorizaciones',
    lazy: async () => ({
      Component: (await import('./autorizaciones/AutorizacionesPage')).AutorizacionesPage,
    }),
  },
  {
    path: 'autorizaciones/:uuid',
    lazy: async () => ({
      Component: (await import('./autorizaciones/AutorizacionPage')).AutorizacionPage,
    }),
  },
  {
    path: 'horarios-de-acceso',
    lazy: async () => {
      const { HorariosPage } = await import('./horarios/HorariosPage')
      return {
        Component: () => (
          <RequirePermission permission={['identidad.franjas', 'identidad.consultar']}>
            <HorariosPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'actividad',
    lazy: async () => {
      const { ActividadPage } = await import('./actividad/ActividadPage')
      return {
        Component: () => (
          <RequirePermission permission="identidad.ver_actividad">
            <ActividadPage />
          </RequirePermission>
        ),
      }
    },
  },
  // Sin <RequirePermission>: quien administra un área entra sin el casillero (ADR-004 §5).
  // Lo decide el servidor, y un 403 se muestra como «sin permiso».
  {
    path: 'permisos',
    lazy: async () => ({ Component: (await import('./matriz/MatrizPage')).MatrizPage }),
  },
]
