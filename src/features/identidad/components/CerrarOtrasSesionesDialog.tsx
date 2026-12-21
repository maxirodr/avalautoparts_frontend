import { useMutation } from '@tanstack/react-query'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { cerrarOtrasSesiones } from '../api/identidadApi'
import { confirmarConContrasenaSchema } from '../schemas/contrasenaSchemas'
import { showServerError } from '@/shared/forms/showServerError'

interface CerrarOtrasSesionesDialogProps {
  onClose: () => void
  onDone: (message: string) => void
}

export function CerrarOtrasSesionesDialog({ onClose, onDone }: CerrarOtrasSesionesDialogProps) {
  const form = useZodForm(confirmarConContrasenaSchema, { defaultValues: { password: '' } })
  const cerrar = useMutation({
    mutationFn: ({ password }: { password: string }) => cerrarOtrasSesiones(password),
    onSuccess: ({ message }) => {
      onDone(message ?? 'Listo: se cerró tu sesión en los otros equipos.')
    },
    onError: (error) => {
      showServerError(error, form.setError, ['password'])
    },
  })
  const onSubmit = form.handleSubmit((values) => {
    cerrar.mutate(values)
  })

  return (
    <Dialog
      title="Cerrar sesión en otros equipos"
      description="Tu sesión sigue abierta en este equipo. Para confirmar, escribí tu contraseña."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <FormMessage message={form.formState.errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={cerrar.isPending}>
            {cerrar.isPending ? 'Cerrando…' : 'Cerrar las otras sesiones'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
