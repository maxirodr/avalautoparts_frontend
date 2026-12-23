import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { showServerError } from '@/shared/forms/showServerError'
import { guardar, type Guardado } from '../api/configuracionApi'

/** Guarda y refresca todo lo del predio: los topes cambian también los lugares libres. */
export function useGuardar<TForm extends FieldValues>(
  setError: UseFormSetError<TForm>,
  campos: readonly Path<TForm>[],
  onListo: () => void,
) {
  const queryClient = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: (guardado: Guardado) => guardar(guardado),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['predio'] })
      onListo()
    },
    onError: (error) => {
      showServerError(error, setError, campos)
    },
  })
  return { guardar: mutate, isPending }
}
