import { useOpcionesDeCasos } from '@/features/casos/useCasos'
import type { SelectOption } from '@/shared/ui/SelectField'

export function useProvincias(): readonly SelectOption[] {
  const { data } = useOpcionesDeCasos()
  return (data?.provincias ?? []).map(({ id, nombre }) => ({ value: String(id), label: nombre }))
}
