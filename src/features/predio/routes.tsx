import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'

/** Las pantallas del predio, cargadas a demanda. */
export const predioAppRoutes: RouteObject[] = [
  {
    path: 'recepcion',
    lazy: async () => {
      const { RecepcionPage } = await import('./pages/RecepcionPage')
      return {
        Component: () => (
          <RequirePermission permission={['predio.recibir', 'predio.consultar']}>
            <RecepcionPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'recepcion/corregir/:envio',
    lazy: async () => {
      const { CorregirRecepcionPage } = await import('./pages/CorregirRecepcionPage')
      return {
        Component: () => (
          <RequirePermission permission="predio.recibir">
            <CorregirRecepcionPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'cambiar-de-lugar',
    lazy: async () => {
      const { CambioDeLugarPage } = await import('./cambio/CambioDeLugarPage')
      return {
        Component: () => (
          <RequirePermission permission="predio.cambiar_ubicacion">
            <CambioDeLugarPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'predio',
    lazy: async () => {
      const { OcupacionPage } = await import('./ocupacion/OcupacionPage')
      return {
        Component: () => (
          <RequirePermission permission={['predio.planificar', 'predio.consultar']}>
            <OcupacionPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    // La controla administración y también quien planifica: lo decide el servidor con su 403.
    path: 'recepciones',
    lazy: async () => ({
      Component: (await import('./ocupacion/RecepcionesPage')).RecepcionesPage,
    }),
  },
  {
    path: 'predio/zonas',
    lazy: async () => {
      const { ConfiguracionPage } = await import('./configuracion/ConfiguracionPage')
      return {
        Component: () => (
          <RequirePermission permission={['predio.configurar', 'predio.consultar']}>
            <ConfiguracionPage />
          </RequirePermission>
        ),
      }
    },
  },
]
