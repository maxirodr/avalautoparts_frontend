import { useFormContext, useWatch } from 'react-hook-form'
import { TextField } from '@/shared/ui/TextField'
import type { OpcionesDeCasos } from '../api/casosApi'
import type { CasoDelAlta } from './casoFormSchema'

const DATOS = [
  ['numero_formulario', 'Número de formulario'],
  ['numero_control', 'Número de control'],
  ['numero_certificado_baja', 'Número de certificado de baja'],
  ['numero_tramite', 'Número de trámite'],
] as const

/** Los formularios que lleva el tipo elegido; si son dos, cada uno dice de qué es. */
export function FormulariosFields({ opciones }: { opciones: OpcionesDeCasos }) {
  const { register, control, formState } = useFormContext<CasoDelAlta>()
  const tipo = useWatch({ control, name: 'tipo_caso' })
  const partes = opciones.tipos_caso.find(({ valor }) => valor === tipo)?.formularios ?? []

  return partes.map(({ parte, etiqueta }) => (
    <fieldset key={parte} className="casos-grupo">
      <legend>{partes.length === 1 ? 'El formulario de baja' : `Formulario · ${etiqueta}`}</legend>
      {DATOS.map(([campo, label]) => (
        <TextField
          key={campo}
          label={label}
          autoComplete="off"
          error={formState.errors.formularios?.[parte]?.[campo]?.message}
          {...register(`formularios.${parte}.${campo}`)}
        />
      ))}
      <TextField label="Fecha" type="date" {...register(`formularios.${parte}.fecha`)} />
    </fieldset>
  ))
}
