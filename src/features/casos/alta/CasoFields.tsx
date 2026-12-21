import { useFormContext, useWatch } from 'react-hook-form'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import type { OpcionesDeCasos } from '../api/casosApi'
import { deOpciones } from '../componentes/opcionesDeLista'
import { useCompania, useCompaniasActivas } from '../useCasos'
import type { CasoDelAlta } from './casoFormSchema'

/** El tipo que lleva variante: el servidor manda las variantes, acá solo se sabe a cuál le tocan. */
const TIPO_CON_VARIANTE = 'formulario_08'

/** El tipo de caso, la compañía con su tramitador y el siniestro. */
export function CasoFields({ opciones }: { opciones: OpcionesDeCasos }) {
  const { register, control, setValue, formState } = useFormContext<CasoDelAlta>()
  const { errors } = formState
  const [tipo, compania, tramitador] = useWatch({
    control,
    name: ['tipo_caso', 'compania', 'tramitador'],
  })
  const companias = useCompaniasActivas()
  const elegida = useCompania(compania)
  const tramitadores = (elegida.data?.tramitadores ?? []).filter(({ activo }) => activo)

  return (
    <fieldset className="casos-grupo">
      <legend>El caso</legend>
      <SelectField
        label="Tipo de caso"
        placeholder="Elegí el tipo"
        options={deOpciones(opciones.tipos_caso)}
        error={errors.tipo_caso?.message}
        {...register('tipo_caso', {
          onChange: () => {
            setValue('variante_08', '')
          },
        })}
      />
      {tipo === TIPO_CON_VARIANTE ? (
        <SelectField
          label="Variante"
          placeholder="Elegí cuál es"
          options={deOpciones(opciones.variantes_08)}
          error={errors.variante_08?.message}
          {...register('variante_08')}
        />
      ) : null}
      <SelectField
        label="Compañía"
        placeholder="Elegí la compañía"
        disabled={companias.data === undefined}
        options={(companias.data ?? []).map(({ uuid, razon_social }) => ({
          value: uuid,
          label: razon_social,
        }))}
        error={errors.compania?.message ?? companias.error?.message}
        {...register('compania', {
          onChange: () => {
            setValue('tramitador', '')
          },
        })}
        value={compania}
      />
      <SelectField
        label="Tramitador"
        placeholder={compania === '' ? 'Elegí primero la compañía' : 'Elegí el tramitador'}
        disabled={elegida.data === undefined}
        options={tramitadores.map(({ uuid, nombre, email }) => ({
          value: uuid,
          label: email === null ? nombre : `${nombre} · ${email}`,
        }))}
        error={errors.tramitador?.message ?? elegida.error?.message}
        {...register('tramitador')}
        value={tramitador}
      />
      <TextField
        label="Número de siniestro"
        autoComplete="off"
        error={errors.numero_siniestro?.message}
        {...register('numero_siniestro')}
      />
    </fieldset>
  )
}
