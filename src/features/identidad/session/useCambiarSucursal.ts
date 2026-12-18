import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cambiarSucursal } from '../api/identidadApi'
import { perfilQueryKey } from './perfilQuery'
import { recordarSucursal } from './ultimaSucursal'

/** Cambia la sucursal de trabajo sin volver a entrar. */
export function useCambiarSucursal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: cambiarSucursal,
    onSuccess: ({ data }) => {
      queryClient.setQueryData(perfilQueryKey, data)
      if (data.sucursal !== null) recordarSucursal(data.sucursal.uuid)
    },
  })
}
