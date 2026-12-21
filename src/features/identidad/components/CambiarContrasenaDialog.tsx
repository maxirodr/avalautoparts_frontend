import { useMutation } from '@tanstack/react-query'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { cambiarContrasena } from '../api/identidadApi'
import { cambiarContrasenaSchema, MIN_PASSWORD } from '../schemas/contrasenaSchemas'
import { showServerError } from '@/shared/forms/showServerError'

interface CambiarContrasenaDialogProps {
  onClose: () => void
  onDone: (message: string) => void
}

export function CambiarContrasenaDialog({ onClose, onDone }: CambiarContrasenaDialogProps) {
  const form = useZodForm(cambiarContrasenaSchema, {
    defaultValues: { actual: '', password: '', password_confirmation: '' },
  })
  const { errors } = form.formState
  const cambiar = useMutation({
    mutationFn: cambiarContrasena,
    onSuccess: ({ message }) => {
      onDone(message ?? 'Listo: tu contraseña cambió.')
    },
    onError: (error) => {
      showServerError(error, form.setError, ['actual', 'password', 'password_confirmation'])
    },
  })
  const onSubmit = form.handleSubmit((values) => {
    cambiar.mutate(values)
  })

  return (
    <Dialog title="Cambiar mi contraseña" onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Contraseña actual"
          type="password"
          autoComplete="current-password"
          error={errors.actual?.message}
          {...form.register('actual')}
        />
        <TextField
          label="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          hint={`Al menos ${MIN_PASSWORD} caracteres.`}
          error={errors.password?.message}
          {...form.register('password')}
        />
        <TextField
          label="Repetí la contraseña nueva"
          type="password"
          autoComplete="new-password"
          error={errors.password_confirmation?.message}
          {...form.register('password_confirmation')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={cambiar.isPending}>
            {cambiar.isPending ? 'Guardando…' : 'Guardar la contraseña'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
