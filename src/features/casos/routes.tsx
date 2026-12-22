import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import {
  PERMISOS_DE_LOGISTICA,
  PERMISOS_QUE_ABREN_CASOS,
  PERMISOS_DE_MAESTROS,
} from './permisosDeCasos'

/** Las pantallas de casos, cargadas a demanda. */
export const casosAppRoutes: RouteObject[] = [
  {
    path: 'casos',
    lazy: async () => {
      const { BandejaDeCasosPage } = await import('./bandeja/BandejaDeCasosPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_ABREN_CASOS}>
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
      {
        path: 'traslados',
        lazy: async () => ({ Component: (await import('./traslados/TrasladosTab')).TrasladosTab }),
      },
      {
        path: 'pagos',
        lazy: async () => ({ Component: (await import('./pagos/PagosTab')).PagosTab }),
      },
      {
        path: 'avisos',
        lazy: async () => ({ Component: (await import('./ficha/AvisosTab')).AvisosTab }),
      },
    ],
  },
  {
    path: 'logistica/bateas/:uuid',
    lazy: async () => {
      const { BateaPage } = await import('./traslados/BateaPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_DE_LOGISTICA}>
            <BateaPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'logistica',
    lazy: async () => {
      const { LogisticaPage } = await import('./traslados/LogisticaPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_DE_LOGISTICA}>
            <LogisticaPage />
          </RequirePermission>
        ),
      }
    },
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./traslados/VehiculosTab')).VehiculosTab }),
      },
      {
        path: 'traslados',
        lazy: async () => ({
          Component: (await import('./traslados/TrasladosEnCursoTab')).TrasladosEnCursoTab,
        }),
      },
      {
        path: 'bateas',
        lazy: async () => ({ Component: (await import('./traslados/BateasTab')).BateasTab }),
      },
      {
        path: 'transportes',
        lazy: async () => {
          const { TransportesTab } = await import('./traslados/TransportesTab')
          return {
            Component: () => (
              <RequirePermission permission={PERMISOS_DE_MAESTROS}>
                <TransportesTab />
              </RequirePermission>
            ),
          }
        },
      },
    ],
  },
  {
    path: 'pagos',
    lazy: async () => {
      const { PagosPage } = await import('./pagos/PagosPage')
      return {
        Component: () => (
          <RequirePermission permission="casos.ver_costos">
            <PagosPage />
          </RequirePermission>
        ),
      }
    },
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('./pagos/FacturasTab')).FacturasTab }),
      },
      {
        path: 'ordenes',
        lazy: async () => ({ Component: (await import('./pagos/OrdenesTab')).OrdenesTab }),
      },
    ],
  },
  {
    path: 'companias',
    lazy: async () => {
      const { CompaniasPage } = await import('./companias/CompaniasPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_DE_MAESTROS}>
            <CompaniasPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'companias/:uuid',
    lazy: async () => {
      const { CompaniaPage } = await import('./companias/CompaniaPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_DE_MAESTROS}>
            <CompaniaPage />
          </RequirePermission>
        ),
      }
    },
  },
]
