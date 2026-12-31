import type { UseFormReturn } from 'react-hook-form'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import type { OpcionesDelPedido } from '../api/pedidoApi'
import type { DatosDelPedido } from './pedidoForm'

interface CamposDeLaOrdenProps {
  opciones: OpcionesDelPedido
  form: UseFormReturn<DatosDelPedido>
}

/** Lo que acompaña a la pieza en la orden: para quién es, dónde se retira, la nota y a quién va. */
export function CamposDeLaOrden({ opciones, form }: CamposDeLaOrdenProps) {
  const { errors } = form.formState
  return (
    <>
      <TextField
        label="Cliente que la espera (opcional)"
        error={errors.cliente_nombre?.message}
        {...form.register('cliente_nombre')}
      />
      <SelectField
        label="Sucursal donde la retira"
        placeholder="Sin definir todavía"
        options={opciones.sucursales_retiro.map(({ uuid: value, nombre }) => ({
          value,
          label: nombre,
        }))}
        error={errors.sucursal_retiro_uuid?.message}
        {...form.register('sucursal_retiro_uuid')}
      />
      <TextAreaField
        label="Nota para el desarmador (opcional)"
        hint="Por ejemplo: la quiere completa, con el vidrio y el burlete."
        rows={2}
        error={errors.nota?.message}
        {...form.register('nota')}
      />
      <SelectField
        label="Dirigirla a una persona (opcional)"
        placeholder="Al equipo que corresponda"
        options={opciones.personas.map(({ uuid: value, nombre }) => ({ value, label: nombre }))}
        error={errors.dirigida_a_uuid?.message}
        {...form.register('dirigida_a_uuid')}
      />
    </>
  )
}
