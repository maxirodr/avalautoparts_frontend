import type { RouteObject } from 'react-router'
import { RequirePermission } from '@/app/guards/RequirePermission'
import { compactacionRoutes } from './compactacion/routes'
import { equivalenciasRoutes } from './equivalencias/routes'
import { faltantesRoutes } from './faltantes/routes'
import { movimientosRoutes } from './movimientos/routes'
import { PERMISOS_QUE_VEN_EL_VEHICULO } from './partido/textos'

/** Las pantallas del stock, cargadas a demanda. */
export const stockAppRoutes: RouteObject[] = [
  {
    path: 'stock',
    lazy: async () => {
      const { MostradorPage } = await import('./pages/MostradorPage')
      return {
        Component: () => (
          <RequirePermission permission="stock.consultar">
            <MostradorPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    // La abre el mostrador y también el depósito: lo decide el servidor con su 403.
    path: 'stock/piezas/:pieza',
    lazy: async () => ({ Component: (await import('./pages/PiezaPage')).PiezaPage }),
  },
  {
    path: 'stock/piezas-sugeridas',
    lazy: async () => {
      const { SugeridasPage } = await import('./confirmacion/SugeridasPage')
      return {
        Component: () => (
          <RequirePermission permission={['stock.confirmar_pieza', 'stock.consultar_todo']}>
            <SugeridasPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'stock/piezas-sugeridas/:caso',
    lazy: async () => {
      const { SugeridasDelVehiculoPage } = await import('./confirmacion/SugeridasDelVehiculoPage')
      return {
        Component: () => (
          <RequirePermission permission={['stock.confirmar_pieza', 'stock.consultar_todo']}>
            <SugeridasDelVehiculoPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    // La ven quien arma las estanterías y quien trabaja en el depósito: lo decide el servidor con su 403.
    path: 'stock/depositos',
    lazy: async () => ({
      Component: (await import('./depositos/DepositosPage')).DepositosPage,
    }),
  },
  {
    path: 'stock/deposito',
    lazy: async () => {
      const { DepositoPage } = await import('./deposito/DepositoPage')
      return {
        Component: () => (
          <RequirePermission
            permission={['stock.deposito', 'stock.pegar_oblea', 'stock.consultar_todo']}
          >
            <DepositoPage />
          </RequirePermission>
        ),
      }
    },
  },
  {
    path: 'stock/vehiculos/:caso',
    lazy: async () => {
      const { VehiculoPartidoPage } = await import('./partido/VehiculoPartidoPage')
      return {
        Component: () => (
          <RequirePermission permission={PERMISOS_QUE_VEN_EL_VEHICULO}>
            <VehiculoPartidoPage />
          </RequirePermission>
        ),
      }
    },
  },
  ...movimientosRoutes,
  ...faltantesRoutes,
  ...equivalenciasRoutes,
  ...compactacionRoutes,
]
