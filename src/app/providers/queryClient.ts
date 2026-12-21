import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/shared/api/apiErrors'

const MAX_NETWORK_RETRIES = 3

/** Los 4xx no se reintentan (el usuario o el permiso tienen que cambiar); la falta de señal sí. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && error.status < 500) return false
  return failureCount < MAX_NETWORK_RETRIES
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        // Sin señal el pedido falla y se dice, en lugar de quedar cargando para siempre.
        networkMode: 'always',
        refetchOnReconnect: true,
      },
      mutations: {
        // Una mutación no se reintenta sola: la idempotencia la garantiza el backend,
        // pero el reintento lo decide el usuario.
        retry: false,
        networkMode: 'always',
      },
    },
  })
}
