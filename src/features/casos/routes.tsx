import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'

/** Las pantallas de casos, cargadas a demanda. */
export const casosAppRoutes: RouteObject[] = [
  {
    path: 'casos',
    lazy: async () => {
      const { BandejaDeCasosPage } = await import('./bandeja/BandejaDeCasosPage')
      return {
        Component: () => (
          <RequirePermission permission="casos.ver">
            <BandejaDeCasosPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'casos/nuevo',
    lazy: async () => {
      const { NuevoCasoPage } = await import('./alta/NuevoCasoPage')
      return {
        Component: () => (
          <RequirePermission permission="casos.crear">
            <NuevoCasoPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'casos/:uuid/completar',
    lazy: async () => {
      const { CompletarCasoPage } = await import('./alta/CasoExistentePage')
      return {
        Component: () => (
          <RequirePermission permission="casos.crear">
            <CompletarCasoPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'casos/:uuid/editar',
    lazy: async () => {
      const { EditarCasoPage } = await import('./alta/CasoExistentePage')
      return {
        Component: () => (
          <RequirePermission permission="casos.editar">
            <EditarCasoPage />
          </RequirePermission>
        ),
      }
    },
  },
  // Sin <RequirePermission>: también abre la ficha quien autoriza la anulación o marca el caso
  // complicado, sin ver la bandeja. Lo decide el servidor, y un 403 se muestra como «sin permiso».
  {
    path: 'casos/:uuid',
    lazy: async () => ({
      Component: (await import('./ficha/FichaDelCasoLayout')).FichaDelCasoLayout,
    }),
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./ficha/FichaTab')).FichaTab }),
      },
      {
        path: 'documentos',
        lazy: async () => ({ Component: (await import('./ficha/DocumentosTab')).DocumentosTab }),
      },
    ],
  },
]
