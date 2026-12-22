import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import type { Permission } from '@/app/permissions/permission'
import {
  PERMISOS_QUE_VEN_EL_CATALOGO,
  PERMISOS_QUE_VEN_LA_LISTA,
  PERMISOS_QUE_VEN_LA_PLANILLA,
  PERMISOS_QUE_VEN_OBLEAS,
  PERMISOS_QUE_VEN_PARA_PEGAR,
  PERMISOS_QUE_VEN_TRAMITES,
} from './permisosDeTramites'

/** Cada pantalla se carga a demanda y pide su permiso. */
const pantalla = (
  path: string,
  permission: Permission | readonly Permission[],
  cargar: () => Promise<ComponentType>,
): RouteObject => ({
  path,
  lazy: async () => {
    const Pantalla = await cargar()
    return {
      Component: () => (
        <RequirePermission permission={permission}>
          <Pantalla />
        </RequirePermission>
      ),
    }
  },
})

export const tramitesAppRoutes: RouteObject[] = [
  pantalla(
    'tramites',
    PERMISOS_QUE_VEN_TRAMITES,
    async () => (await import('./bandeja/BandejaDeTramitesPage')).BandejaDeTramitesPage,
  ),
  pantalla(
    'tramites/reiterativos',
    PERMISOS_QUE_VEN_TRAMITES,
    async () => (await import('./bandeja/ReiterativosPage')).ReiterativosPage,
  ),
  pantalla(
    'tramites/por-definir',
    PERMISOS_QUE_VEN_TRAMITES,
    async () => (await import('./bandeja/PorDefinirPage')).PorDefinirPage,
  ),
  pantalla(
    'tramites/pedir-urgente',
    'tramites.pedir_urgente',
    async () => (await import('./bandeja/PedirUrgentePage')).PedirUrgentePage,
  ),
  pantalla(
    'tramites/:uuid',
    PERMISOS_QUE_VEN_TRAMITES,
    async () => (await import('./ficha/TramitePage')).TramitePage,
  ),
  pantalla(
    'tramites/:uuid/piezas',
    PERMISOS_QUE_VEN_LA_LISTA,
    async () => (await import('./lista/ArmarListaPage')).ArmarListaPage,
  ),
  pantalla(
    'tramites/:uuid/planilla',
    PERMISOS_QUE_VEN_LA_PLANILLA,
    async () => (await import('./planilla/PlanillaPage')).PlanillaPage,
  ),
  pantalla(
    'tramites/:uuid/anexo-del-ingeniero',
    PERMISOS_QUE_VEN_TRAMITES,
    async () => (await import('./anexo/AnexoDelIngenieroPage')).AnexoDelIngenieroPage,
  ),
  pantalla(
    'obleas',
    PERMISOS_QUE_VEN_OBLEAS,
    async () => (await import('./obleas/StockDeObleasPage')).StockDeObleasPage,
  ),
  pantalla(
    'obleas/para-pegar',
    PERMISOS_QUE_VEN_PARA_PEGAR,
    async () => (await import('./obleas/ParaPegarPage')).ParaPegarPage,
  ),
  pantalla(
    'catalogo-de-piezas',
    PERMISOS_QUE_VEN_EL_CATALOGO,
    async () => (await import('./catalogo/CatalogoPage')).CatalogoPage,
  ),
]
