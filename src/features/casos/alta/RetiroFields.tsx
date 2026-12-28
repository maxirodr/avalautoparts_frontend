import { useFormContext } from 'react-hook-form'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import type { OpcionesDeCasos } from '../api/casosApi'
import { LugarField } from '../traslados/LugarField'
import { deItems } from '../componentes/opcionesDeLista'
import type { CasoDelAlta } from './casoFormSchema'

/** De dónde se retira: el vehículo puede tener RP y estar todavía en otra provincia. */
export function RetiroFields({ opciones }: { opciones: OpcionesDeCasos }) {
  const { register, formState } = useFormContext<CasoDelAlta>()
  const { errors } = formState
  return (
    <fieldset className="casos-grupo">
      <legend>De dónde se retira</legend>
      <LugarField
        label="Dónde está hoy"
        placeholder="Todavía no se sabe"
        error={errors.ubicacion_inicial?.message}
        {...register('ubicacion_inicial')}
      />
      <SelectField
        label="Provincia"
        placeholder="Elegí la provincia"
        options={deItems(opciones.provincias)}
        error={errors.retiro_provincia_id?.message}
        {...register('retiro_provincia_id')}
      />
      <TextField
        label="Localidad"
        error={errors.retiro_localidad?.message}
        {...register('retiro_localidad')}
      />
      <div className="casos-grupo__ancho">
        <TextAreaField
          label="Datos para el retiro"
          rows={2}
          error={errors.datos_retiro?.message}
          {...register('datos_retiro')}
        />
      </div>
      <div className="casos-grupo__ancho">
        <TextAreaField
          label="Comentario"
          rows={2}
          error={errors.comentario?.message}
          {...register('comentario')}
        />
      </div>
    </fieldset>
  )
}
