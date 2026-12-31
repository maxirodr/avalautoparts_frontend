import { useFieldArray, type UseFormReturn } from 'react-hook-form'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField, type SelectOption } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { MODELO_VACIO, type FormDeEquivalencia } from './equivalenciaForm'

interface ModelosDeLaEquivalenciaProps {
  form: UseFormReturn<FormDeEquivalencia>
  /** Los modelos, agrupados por marca. */
  modelos: readonly SelectOption[]
}

/** A qué modelos y años les sirve la pieza: un renglón por modelo, con su rango de años. */
export function ModelosDeLaEquivalencia({ form, modelos }: ModelosDeLaEquivalenciaProps) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'modelos' })
  const errores = form.formState.errors.modelos
  return (
    <fieldset className="equivalencia__modelos">
      <legend className="field__label">Modelos a los que les sirve</legend>
      {fields.map((renglon, i) => (
        <div
          key={renglon.id}
          className="equivalencia__renglon"
          role="group"
          aria-label={`Modelo ${i + 1}`}
        >
          <SelectField
            label="Modelo"
            placeholder="Elegí el modelo"
            options={modelos}
            error={errores?.[i]?.modelo_id?.message}
            {...form.register(`modelos.${i}.modelo_id`)}
          />
          <TextField
            label="Desde el año"
            inputMode="numeric"
            maxLength={4}
            error={errores?.[i]?.anio_desde?.message}
            {...form.register(`modelos.${i}.anio_desde`)}
          />
          <TextField
            label="Hasta el año"
            inputMode="numeric"
            maxLength={4}
            error={errores?.[i]?.anio_hasta?.message}
            {...form.register(`modelos.${i}.anio_hasta`)}
          />
          <TextField
            label="Nota (opcional)"
            maxLength={255}
            error={errores?.[i]?.nota?.message}
            {...form.register(`modelos.${i}.nota`)}
          />
          {fields.length > 1 ? (
            <Button
              aria-label={`Sacar el modelo ${i + 1}`}
              onClick={() => {
                remove(i)
              }}
            >
              Sacar
            </Button>
          ) : null}
        </div>
      ))}
      <FormMessage message={errores?.message ?? errores?.root?.message} />
      <Button
        onClick={() => {
          append(MODELO_VACIO)
        }}
      >
        Sumar otro modelo
      </Button>
    </fieldset>
  )
}
