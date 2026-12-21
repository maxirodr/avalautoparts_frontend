import { useController, useFormContext } from 'react-hook-form'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import type { DatosDePersona } from './personaSchemas'
import type { OpcionesDePersonas } from './personasApi'

interface DatosDePersonaFieldsProps {
  opciones: OpcionesDePersonas
  /** El área que ya tiene: se muestra aunque quien edita no la administre. */
  areaActual?: string | undefined
}

/** Los datos comunes del alta y de la edición. Va dentro de un `<FormProvider>`. */
export function DatosDePersonaFields({ opciones, areaActual }: DatosDePersonaFieldsProps) {
  const { register, control, formState } = useFormContext<DatosDePersona>()
  const sucursales = useController({ control, name: 'sucursales' })
  const areas = opciones.areas.filter(({ uuid, asignable }) => asignable || uuid === areaActual)
  const { errors } = formState

  return (
    <>
      <TextField
        label="Nombre"
        autoComplete="off"
        error={errors.nombre?.message}
        {...register('nombre')}
      />
      <TextField
        label="Usuario"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.usuario?.message}
        {...register('usuario')}
      />
      <TextField
        label="Correo"
        type="email"
        autoComplete="off"
        error={errors.email?.message}
        {...register('email')}
      />
      <SelectField
        label="Área"
        placeholder="Sin área"
        options={areas.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
        error={errors.area?.message}
        {...register('area')}
      />
      <CheckboxGroup
        legend="Sucursales"
        hint="Sin ninguna marcada, puede trabajar en todas. La primera que marques es la principal."
        options={opciones.sucursales.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
        value={sucursales.field.value}
        onChange={(value) => {
          sucursales.field.onChange(value)
        }}
        error={errors.sucursales?.message}
      />
    </>
  )
}
