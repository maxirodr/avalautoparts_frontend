import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import type { SessionState } from '@/app/permissions/permission'
import { SessionProvider } from '@/app/permissions/SessionProvider'
import type { Perfil } from '@/features/identidad/api/perfilSchema'
import { PerfilContext } from '@/features/identidad/session/PerfilContext'
import { DraftOwnerContext } from '@/shared/forms/draftRef'

interface Options {
  perfil?: Perfil
  path?: string
  /** La dirección con la que se entra, si `path` tiene parámetros. */
  entry?: string
  /** La solapa que se ve adentro, si `ui` es un armazón con <Outlet>. */
  children?: ReactElement
  /** Pantallas extra a las que se puede navegar (para verificar redirecciones). */
  otherRoutes?: Record<string, ReactElement>
}

/** Monta una pantalla con router en memoria, TanStack Query sin reintentos y la sesión dada. */
export function renderWithProviders(
  ui: ReactElement,
  { perfil, path = '/', entry = path, children, otherRoutes = {} }: Options = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const session: SessionState =
    perfil === undefined
      ? { status: 'anonymous' }
      : { status: 'authenticated', permissions: new Set(perfil.permisos) }
  const router = createMemoryRouter(
    [
      {
        path,
        element: ui,
        ...(children === undefined ? {} : { children: [{ index: true, element: children }] }),
      },
      ...Object.entries(otherRoutes).map(([routePath, element]) => ({ path: routePath, element })),
    ],
    { initialEntries: [entry] },
  )

  const result = render(
    <QueryClientProvider client={queryClient}>
      <SessionProvider initialState={session}>
        <PerfilContext value={perfil ?? null}>
          <DraftOwnerContext value={perfil?.uuid ?? null}>
            <RouterProvider router={router} />
          </DraftOwnerContext>
        </PerfilContext>
      </SessionProvider>
    </QueryClientProvider>,
  )
  return { ...result, router, queryClient }
}

export const perfilDePrueba: Perfil = {
  uuid: 'usuario-prueba-1',
  nombre: 'Vendedora de Prueba',
  usuario: 'vendedora.prueba',
  email: 'vendedora@e2e.test',
  roles: [{ uuid: 'rol-1', nombre: 'Vendedor' }],
  permisos: ['ventas.crear'],
  sucursal: { uuid: 'suc-centro', nombre: 'Centro' },
  sucursales: [
    { uuid: 'suc-centro', nombre: 'Centro' },
    { uuid: 'suc-ruta', nombre: 'Ruta' },
  ],
  turno_vence_at: null,
  administra_personas: false,
}

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
