import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  fetchDestinatarios,
  fetchHorarios,
  guardarDestinatarios,
  guardarHorario,
} from './horariosApi'

const horariosQueryKey = ['identidad', 'horarios'] as const
const destinatariosQueryKey = ['identidad', 'avisos-fuera-de-horario'] as const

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

export const useDestinatarios = () =>
  useQuery({
    queryKey: destinatariosQueryKey,
    queryFn: async () => (await fetchDestinatarios()).data,
  })

export function useGuardarDestinatarios() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: guardarDestinatarios,
    onSuccess: ({ data }) => {
      queryClient.setQueryData(destinatariosQueryKey, data)
    },
  })
}
