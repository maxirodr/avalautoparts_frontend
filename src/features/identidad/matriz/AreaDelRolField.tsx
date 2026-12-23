import type { UseFormRegisterReturn } from 'react-hook-form'
import { SelectField } from '@/shared/ui/SelectField'
import type { AreaQueAdministra } from './areaDelRol'

interface AreaDelRolFieldProps {
  areas: readonly AreaQueAdministra[] | null
  error: string | undefined
  registro: UseFormRegisterReturn
}

export function AreaDelRolField({ areas, error, registro }: AreaDelRolFieldProps) {
  if (areas === null) return null
  return (
    <SelectField
      {...(areas.length === 1 ? {} : { placeholder: 'Elegí una de tus áreas' })}
      label="Área del rol"
      options={areas.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
      error={error}
      {...registro}
    />
  )
}
