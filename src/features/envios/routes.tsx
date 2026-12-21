import type { RouteObject } from 'react-router'
import { RUTA_SIN_ENVIAR } from './rutasDeEnvios'

/** Lo que quedó sin enviar en este equipo. Es de cada persona: la ve cualquiera con sesión. */
export const enviosAppRoutes: RouteObject[] = [
  {
    path: RUTA_SIN_ENVIAR.slice(1),
    lazy: async () => ({ Component: (await import('./SinEnviarPage')).SinEnviarPage }),
  },
]
