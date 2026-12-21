import { queryOptions } from '@tanstack/react-query'
import { fetchPerfil } from '../api/identidadApi'
import { perfilConRespaldo } from './perfilDelEquipo'

export const perfilQueryKey = ['identidad', 'perfil'] as const

export const perfilQueryOptions = queryOptions({
  queryKey: perfilQueryKey,
  queryFn: ({ signal }) => perfilConRespaldo(async () => (await fetchPerfil(signal)).data),
})
