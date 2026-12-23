import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ApiSuccess } from '@/shared/api/envelope'
import { fetchPlanilla, fetchPlanillas, type Planilla } from '../api/planillasApi'
import { TRAMITES_KEY } from '../hooks/useTramites'

const claveDeLaPlanilla = (uuid: string | null) => [...TRAMITES_KEY, 'planilla', uuid] as const

export const usePlanillas = (tramite: string, enabled = true) =>
  useQuery({
    queryKey: [...TRAMITES_KEY, 'planillas', tramite],
    queryFn: async () => (await fetchPlanillas(tramite)).data,
    enabled,
  })

export const usePlanilla = (uuid: string | null) =>
  useQuery({
    queryKey: claveDeLaPlanilla(uuid),
    queryFn: async () => (await fetchPlanilla(uuid ?? '')).data,
    enabled: uuid !== null,
  })

/** Subir, corregir un renglón o cargar: siempre vuelve la planilla entera, ya revisada. */
export function useCambiarPlanilla<TDatos>(
  cambiar: (datos: TDatos) => Promise<ApiSuccess<Planilla>>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(claveDeLaPlanilla(data.uuid), data)
      await queryClient.invalidateQueries({ queryKey: TRAMITES_KEY })
    },
  })
}
