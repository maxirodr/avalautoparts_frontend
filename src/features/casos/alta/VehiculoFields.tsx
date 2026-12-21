import { useFormContext, useWatch } from 'react-hook-form'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import type { OpcionesDeCasos } from '../api/casosApi'
import { deItems } from '../componentes/opcionesDeLista'
import { useModelos } from '../useCasos'
import type { CasoDelAlta } from './casoFormSchema'

const TIPOS_DE_VEHICULO = [
  { value: 'auto', label: 'Auto' },
  { value: 'camioneta', label: 'Camioneta' },
  { value: 'camion', label: 'Camión' },
]

const POR_CARGAR = 'Por cargar en la recepción'

/** Los datos del vehículo: lo que se repite se elige de una lista, no se escribe a mano. */
export function VehiculoFields({ opciones }: { opciones: OpcionesDeCasos }) {
  const { register, control, setValue, formState } = useFormContext<CasoDelAlta>()
  const errores = formState.errors.vehiculo
  const [marca, modelo] = useWatch({ control, name: ['vehiculo.marca_id', 'vehiculo.modelo_id'] })
  const modelos = useModelos(marca)

  return (
    <fieldset className="casos-grupo">
      <legend>El vehículo</legend>
      <TextField
        label="Dominio"
        autoCapitalize="characters"
        autoComplete="off"
        error={errores?.dominio?.message}
        {...register('vehiculo.dominio')}
      />
      <SelectField
        label="Marca"
        placeholder="Elegí la marca"
        options={deItems(opciones.marcas)}
        error={errores?.marca_id?.message}
        {...register('vehiculo.marca_id', {
          onChange: () => {
            setValue('vehiculo.modelo_id', '')
          },
        })}
      />
      <SelectField
        label="Modelo"
        placeholder={marca === '' ? 'Elegí primero la marca' : 'Elegí el modelo'}
        disabled={modelos.data === undefined}
        options={deItems(modelos.data)}
        error={errores?.modelo_id?.message ?? modelos.error?.message}
        {...register('vehiculo.modelo_id')}
        value={modelo}
      />
      <TextField
        label="Año"
        inputMode="numeric"
        maxLength={4}
        error={errores?.anio?.message}
        {...register('vehiculo.anio')}
      />
      <TextField
        label="Submodelo"
        error={errores?.submodelo?.message}
        {...register('vehiculo.submodelo')}
      />
      <SelectField
        label="Qué es"
        placeholder="Auto, camioneta o camión"
        options={TIPOS_DE_VEHICULO}
        error={errores?.tipo_vehiculo?.message}
        {...register('vehiculo.tipo_vehiculo')}
      />
      <SelectField
        label="Combustible"
        placeholder="Elegí el combustible"
        options={deItems(opciones.combustibles)}
        error={errores?.combustible_id?.message}
        {...register('vehiculo.combustible_id')}
      />
      <SelectField
        label="Color"
        placeholder="Elegí el color"
        options={deItems(opciones.colores)}
        error={errores?.color_id?.message}
        {...register('vehiculo.color_id')}
      />
      <label className="checkbox-field">
        <input type="checkbox" {...register('vehiculo.tiene_gnc')} />
        Tiene GNC
      </label>
      <TextField
        label="Marca del motor"
        error={errores?.marca_motor?.message}
        {...register('vehiculo.marca_motor')}
      />
      <TextField
        label="Número de motor"
        placeholder={POR_CARGAR}
        autoComplete="off"
        error={errores?.numero_motor?.message}
        {...register('vehiculo.numero_motor')}
      />
      <TextField
        label="Marca del chasis"
        error={errores?.marca_chasis?.message}
        {...register('vehiculo.marca_chasis')}
      />
      <TextField
        label="Número de chasis"
        placeholder={POR_CARGAR}
        autoComplete="off"
        error={errores?.numero_chasis?.message}
        {...register('vehiculo.numero_chasis')}
      />
    </fieldset>
  )
}
