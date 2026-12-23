import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchHorarios, guardarHorario } from './horariosApi'

const horariosQueryKey = ['identidad', 'horarios'] as const

export const useHorarios = () =>
  useQuery({ queryKey: horariosQueryKey, queryFn: async () => (await fetchHorarios()).data })

export function useGuardarHorario() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardarHorario,
    onSuccess: ({ data }) => {
      queryClient.setQueryData(horariosQueryKey, data)
    },
  })
}
