import type { ComponentProps } from 'react'
import { FormMessage } from '@/shared/ui/FormMessage'
import { useOpcionesDeCasos } from '../useCasos'
import { FiltrosDelCostado } from './FiltrosDelCostado'

type Props = Omit<ComponentProps<typeof FiltrosDelCostado>, 'opciones'>

/** Los filtros esperan las palabras del cliente; si no llegan, la bandeja se usa igual. */
export function FiltrosConOpciones(props: Props) {
  const { data, error } = useOpcionesDeCasos()
  if (data === undefined) return <FormMessage message={error?.message} />
  return <FiltrosDelCostado {...props} opciones={data} />
}
