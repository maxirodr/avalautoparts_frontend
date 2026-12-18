import { QueryClientProvider } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { SessionProvider } from '@/app/permissions/SessionProvider'
import { IdentidadSession } from '@/features/identidad/session/IdentidadSession'
import { createQueryClient } from './queryClient'

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      {/* Arranca "cargando": IdentidadSession pregunta al backend si ya hay sesión. */}
      <SessionProvider initialState={{ status: 'loading' }}>
        <IdentidadSession>{children}</IdentidadSession>
      </SessionProvider>
    </QueryClientProvider>
  )
}
