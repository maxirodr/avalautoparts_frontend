import { useMutation } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { restablecerContrasena } from '../api/identidadApi'
import { AuthLayout } from '../components/AuthLayout'
import { showServerError } from '@/shared/forms/showServerError'
import {
  MIN_PASSWORD,
  restablecerSchema,
  type RestablecerValues,
} from '../schemas/contrasenaSchemas'
import { RUTA_ENTRAR, RUTA_OLVIDE } from '../session/navegacionDeSesion'

/** Llega desde el enlace del correo: `recuperar-contrasena?token=…&email=…`. */
export function RecuperarContrasenaPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const email = params.get('email') ?? ''
  const form = useZodForm(restablecerSchema, {
    defaultValues: { password: '', password_confirmation: '' },
  })
  const { errors } = form.formState
  const restablecer = useMutation({
    mutationFn: (values: RestablecerValues) => restablecerContrasena({ ...values, token, email }),
    onError: (error) => {
      showServerError(error, form.setError, ['password', 'password_confirmation'])
    },
  })
  const onSubmit = form.handleSubmit((values) => {
    restablecer.mutate(values)
  })

  if (token === '' || email === '') {
    return (
      <AuthLayout
        title="Enlace incompleto"
        subtitle="Este enlace no sirve para elegir una contraseña."
      >
        <div className="auth__links">
          <Link to={RUTA_OLVIDE}>Pedir un enlace nuevo</Link>
        </div>
      </AuthLayout>
    )
  }

  if (restablecer.isSuccess) {
    return (
      <AuthLayout title="Contraseña nueva lista">
        <FormMessage tone="success" message={restablecer.data.message ?? 'Ya podés entrar.'} />
        <div className="auth__links">
          <Link to={RUTA_ENTRAR}>Entrar</Link>
        </div>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout title="Elegí una contraseña nueva" subtitle={`Para ${email}`}>
      <form className="auth__form" noValidate onSubmit={(event) => void onSubmit(event)}>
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
        <Button
          type="submit"
          className="button--primary button--block button--large"
          disabled={restablecer.isPending}
        >
          {restablecer.isPending ? 'Guardando…' : 'Guardar la contraseña'}
        </Button>
        <div className="auth__links">
          <Link to={RUTA_OLVIDE}>Pedir un enlace nuevo</Link>
        </div>
      </form>
    </AuthLayout>
  )
}
