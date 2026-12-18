import { queryOptions } from '@tanstack/react-query'
import { fetchPerfil } from '../api/identidadApi'

export const perfilQueryKey = ['identidad', 'perfil'] as const

export const perfilQueryOptions = queryOptions({
  queryKey: perfilQueryKey,
  queryFn: async ({ signal }) => (await fetchPerfil(signal)).data,
})
