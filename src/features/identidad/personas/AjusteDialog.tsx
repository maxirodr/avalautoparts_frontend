import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { useWatch } from 'react-hook-form'
import { showServerError } from '@/shared/forms/showServerError'
import { ajusteSchema } from './personaSchemas'
import {
  guardarAjuste,
  type AjusteNuevo,
  type FichaDePersona,
  type OpcionesDePersonas,
} from './personasApi'
import { useCambiarPersona } from './usePersonas'

interface AjusteDialogProps {
  persona: FichaDePersona
  opciones: OpcionesDePersonas
  onClose: () => void
  onDone: (message: string) => void
}

/** Sumar o quitar un acceso concreto a una persona, sin crear un rol para ella (§5.2). */
export function AjusteDialog({ persona, opciones, onClose, onDone }: AjusteDialogProps) {
  const form = useZodForm(ajusteSchema, {
    defaultValues: { efecto: 'concede', clave: '', motivo: '' },
  })
  const efecto = useWatch({ control: form.control, name: 'efecto' })
  const guardar = useCambiarPersona((ajuste: AjusteNuevo) => guardarAjuste(persona.uuid, ajuste))
  const { errors } = form.formState
  // Se suma lo que hoy no tiene y se quita lo que hoy tiene.
  const permisos = opciones.permisos.filter(
    ({ clave, ajustable }) =>
      ajustable && persona.permisos.includes(clave) === (efecto === 'quita'),
  )
  const elegirEfecto = form.register('efecto', {
    onChange: () => {
      form.setValue('clave', '')
    },
  })
  const onSubmit = form.handleSubmit((values) => {
    guardar.mutate(values, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Se guardó el acceso puntual.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['efecto', 'clave', 'motivo'])
      },
    })
  })

  return (
    <Dialog
      title="Sumar o quitar un acceso"
      description={`Vale solo para ${persona.nombre} y gana sobre lo que le dan sus roles.`}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <fieldset className="dialog__fieldset">
          <legend>Qué hacer</legend>
          <label className="checkbox-field">
            <input type="radio" value="concede" {...elegirEfecto} />
            Sumarle un acceso que hoy no tiene
          </label>
          <label className="checkbox-field">
            <input type="radio" value="quita" {...elegirEfecto} />
            Quitarle un acceso que hoy tiene
          </label>
        </fieldset>
        <SelectField
          label="Acceso"
          placeholder={permisos.length === 0 ? 'No hay accesos para elegir' : 'Elegí el acceso'}
          options={permisos.map(({ clave, descripcion, area }) => ({
            value: clave,
            label: descripcion,
            group: area,
          }))}
          error={errors.clave?.message}
          {...form.register('clave')}
        />
        <TextField
          label="Motivo"
          autoComplete="off"
          hint="Queda en el registro de actividad."
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar el acceso'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
