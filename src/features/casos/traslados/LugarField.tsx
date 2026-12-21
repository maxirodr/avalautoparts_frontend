import type { ComponentProps } from 'react'
import { SelectField } from '@/shared/ui/SelectField'
import { useUbicaciones } from './useTraslados'

type LugarFieldProps = Omit<ComponentProps<typeof SelectField>, 'options'>

/** Un lugar de la lista de ubicaciones; no se escribe a mano. */
export function LugarField({ error, placeholder = 'Elegí el lugar', ...props }: LugarFieldProps) {
  const ubicaciones = useUbicaciones()
  return (
    <SelectField
      {...props}
      placeholder={placeholder}
      options={(ubicaciones.data ?? [])
        .filter(({ activo }) => activo)
        .map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
      error={error ?? ubicaciones.error?.message}
    />
  )
}
