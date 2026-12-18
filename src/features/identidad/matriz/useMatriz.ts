import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { perfilQueryKey } from '../session/perfilQuery'
import {
  borrarRol,
  crearRol,
  editarRol,
  fetchMatriz,
  guardarMatriz,
  type CambiosDeRol,
  type Matriz,
} from './matrizApi'

export const matrizQueryKey = ['identidad', 'matriz'] as const

export function useMatriz() {
  return useQuery({ queryKey: matrizQueryKey, queryFn: async () => (await fetchMatriz()).data })
}

/** Tras cualquier cambio: la grilla nueva y, por si cambiaron los míos, mis permisos. */
function useAlCambiarMatriz() {
  const queryClient = useQueryClient()
  return async (matriz: Matriz | null) => {
    if (matriz === null) await queryClient.invalidateQueries({ queryKey: matrizQueryKey })
    else queryClient.setQueryData(matrizQueryKey, matriz)
    await queryClient.invalidateQueries({ queryKey: perfilQueryKey })
  }
}

export function useGuardarMatriz() {
  const alCambiar = useAlCambiarMatriz()
  return useMutation({ mutationFn: guardarMatriz, onSuccess: ({ data }) => alCambiar(data) })
}

export function useCrearRol() {
  const alCambiar = useAlCambiarMatriz()
  return useMutation({ mutationFn: crearRol, onSuccess: ({ data }) => alCambiar(data) })
}

export function useEditarRol(uuid: string) {
  const alCambiar = useAlCambiarMatriz()
  return useMutation({
    mutationFn: (cambios: CambiosDeRol) => editarRol(uuid, cambios),
    onSuccess: () => alCambiar(null),
  })
}

export function useBorrarRol(uuid: string) {
  const alCambiar = useAlCambiarMatriz()
  return useMutation({ mutationFn: () => borrarRol(uuid), onSuccess: () => alCambiar(null) })
}
