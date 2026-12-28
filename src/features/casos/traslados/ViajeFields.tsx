import { useFormContext, useWatch } from 'react-hook-form'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { useTransportesActivos } from './useTraslados'
import type { ViajeDelForm } from './viaje'

const QUIEN_LLEVA = [
  { value: 'propia', label: 'Grúa propia' },
  { value: 'tercero', label: 'Un tercero' },
]

/** Quién lo lleva, el chofer, el costo y el comentario: lo mismo para un tramo y para una batea. */
export function ViajeFields({ siempreConTransporte = false }: { siempreConTransporte?: boolean }) {
  const { register, control, formState } = useFormContext<ViajeDelForm>()
  const { errors } = formState
  const lleva = useWatch({ control, name: 'lleva' })
  const transportes = useTransportesActivos()
  const conTransporte = siempreConTransporte || lleva === 'tercero'

  return (
    <>
      <SelectField
        label="Quién lo lleva"
        options={QUIEN_LLEVA}
        error={errors.lleva?.message}
        {...register('lleva')}
      />
      {conTransporte ? (
        <SelectField
          label="Transporte"
          placeholder="Elegí el transporte"
          options={(transportes.data ?? []).map(({ uuid, razon_social }) => ({
            value: uuid,
            label: razon_social,
          }))}
          error={errors.transporte?.message ?? transportes.error?.message}
          {...register('transporte')}
        />
      ) : null}
      <TextField label="Chofer (opcional)" error={errors.chofer?.message} {...register('chofer')} />
      <TextField
        label="Costo (opcional)"
        inputMode="decimal"
        error={errors.costo?.message}
        {...register('costo')}
      />
      <TextField
        label="Comentario (opcional)"
        error={errors.comentario?.message}
        {...register('comentario')}
      />
    </>
  )
}
