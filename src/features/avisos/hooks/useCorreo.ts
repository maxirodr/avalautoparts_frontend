import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchMiCorreo,
  fetchPreferencias,
  guardarMiCorreo,
  guardarPreferencia,
} from '../api/preferenciasApi'

const correoQueryKey = ['avisos-por-correo'] as const

export function useMiCorreo() {
  return useQuery({
    queryKey: [...correoQueryKey, 'mio'],
    queryFn: async () => (await fetchMiCorreo()).data,
  })
}

export function usePreferencias(page: number) {
  return useQuery({
    queryKey: [...correoQueryKey, 'personas', page],
    queryFn: () => fetchPreferencias(page),
    placeholderData: keepPreviousData,
  })
}

export function useGuardarMiCorreo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardarMiCorreo,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: correoQueryKey }),
  })
}

export function useGuardarPreferencia() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardarPreferencia,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: correoQueryKey }),
  })
}
