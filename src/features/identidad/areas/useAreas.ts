import { useQuery } from '@tanstack/react-query'
import { fetchAreas } from './areasApi'

export const areasQueryKey = ['identidad', 'areas'] as const

export const useAreas = () =>
  useQuery({ queryKey: areasQueryKey, queryFn: async () => (await fetchAreas()).data })
