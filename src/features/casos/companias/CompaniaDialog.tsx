import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import { guardarCompania, type CompaniaPedida } from '../api/cambiosDeCompania'
import type { Compania } from '../api/companiasApi'
import { companiaFormSchema, companiaPedida, valoresDeCompania } from './companiaSchemas'
import { COSTO_04C } from './costoDel04c'
import { useCambiarCompanias } from './useCompanias'

interface CompaniaDialogProps {
  /** `null`: una compañía nueva. */
  compania: Compania | null
  onClose: () => void
  onDone: (mensaje: string, compania: Compania) => void
}

const CAMPOS = ['razon_social', 'cuit', 'emails', 'telefono', 'direccion', 'costo_04c'] as const

export function CompaniaDialog({ compania, onClose, onDone }: CompaniaDialogProps) {
  const form = useZodForm(companiaFormSchema, { defaultValues: valoresDeCompania(compania) })
  const { errors } = form.formState
  const guardar = useCambiarCompanias((pedida: CompaniaPedida) =>
    guardarCompania(compania?.uuid ?? null, pedida),
  )
  const onSubmit = form.handleSubmit((valores) => {
    guardar.mutate(companiaPedida(valores), {
      onSuccess: ({ message, data }) => {
        onDone(message ?? 'Se guardaron los datos de la compañía.', data)
      },
      onError: (error) => {
        showServerError(error, form.setError, CAMPOS)
      },
    })
  })

  return (
    <Dialog
      title={compania === null ? 'Sumar una compañía' : 'Datos de la compañía'}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Razón social"
          error={errors.razon_social?.message}
          {...form.register('razon_social')}
        />
        <TextField
          label="CUIT"
          inputMode="numeric"
          error={errors.cuit?.message}
          {...form.register('cuit')}
        />
        <TextAreaField
          label="Correos"
          rows={2}
          hint="Uno por renglón."
          error={errors.emails?.message}
          {...form.register('emails')}
        />
        <TextField
          label="Teléfono"
          type="tel"
          error={errors.telefono?.message}
          {...form.register('telefono')}
        />
        <TextField
          label="Dirección"
          error={errors.direccion?.message}
          {...form.register('direccion')}
        />
        <SelectField
          label="Sus 04C vienen"
          placeholder="Sin definir"
          options={COSTO_04C}
          error={errors.costo_04c?.message}
          {...form.register('costo_04c')}
        />
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('activo')} />
          Se puede elegir al dar de alta un caso
        </label>
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
