import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { guardarTramitador, type TramitadorPedido } from '../api/cambiosDeCompania'
import type { Tramitador } from '../api/companiasApi'
import { tramitadorFormSchema, tramitadorPedido, valoresDeTramitador } from './companiaSchemas'
import { useCambiarCompanias } from './useCompanias'

interface TramitadorDialogProps {
  compania: string
  /** `null`: un tramitador nuevo. */
  tramitador: Tramitador | null
  onClose: () => void
  onDone: (mensaje: string) => void
}

export function TramitadorDialog(props: TramitadorDialogProps) {
  const { compania, tramitador, onClose, onDone } = props
  const form = useZodForm(tramitadorFormSchema, { defaultValues: valoresDeTramitador(tramitador) })
  const { errors } = form.formState
  const guardar = useCambiarCompanias((pedido: TramitadorPedido) =>
    guardarTramitador(compania, tramitador?.uuid ?? null, pedido),
  )
  const onSubmit = form.handleSubmit((valores) => {
    guardar.mutate(tramitadorPedido(valores), {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Se guardaron los datos del tramitador.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['nombre', 'email', 'telefono'])
      },
    })
  })

  return (
    <Dialog
      title={tramitador === null ? 'Sumar un tramitador' : 'Datos del tramitador'}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField label="Nombre" error={errors.nombre?.message} {...form.register('nombre')} />
        <TextField
          label="Correo"
          type="email"
          error={errors.email?.message}
          {...form.register('email')}
        />
        <TextField
          label="Teléfono"
          type="tel"
          error={errors.telefono?.message}
          {...form.register('telefono')}
        />
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('activo')} />
          Sigue trabajando con la compañía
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
