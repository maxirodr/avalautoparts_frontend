import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { pedirRecuperacion } from '../api/identidadApi'
import { AuthLayout } from '../components/AuthLayout'
import { showServerError } from '@/shared/forms/showServerError'
import { olvidoSchema, type OlvidoValues } from '../schemas/contrasenaSchemas'
import { RUTA_ENTRAR } from '../session/navegacionDeSesion'

/** La contraseña se recupera solo por correo (§4). El servidor responde lo mismo exista o no el correo. */
export function OlvideContrasenaPage() {
  const form = useZodForm(olvidoSchema, { defaultValues: { email: '' } })
  const pedido = useMutation({
    mutationFn: ({ email }: OlvidoValues) => pedirRecuperacion(email),
    onError: (error) => {
      showServerError(error, form.setError, ['email'])
    },
  })
  const onSubmit = form.handleSubmit((values) => {
    pedido.mutate(values)
  })

  return (
    <AuthLayout
      title="Recuperar la contraseña"
      subtitle="Escribí el correo de tu usuario y te mandamos un enlace para elegir una nueva."
    >
      <form className="auth__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={form.formState.errors.email?.message}
          {...form.register('email')}
        />
        <FormMessage message={form.formState.errors.root?.server?.message} />
        <FormMessage tone="success" message={pedido.data?.message} />
        <Button
          type="submit"
          className="button--primary button--block button--large"
          disabled={pedido.isPending}
        >
          {pedido.isPending ? 'Enviando…' : 'Mandarme el enlace'}
        </Button>
        <div className="auth__links">
          <Link to={RUTA_ENTRAR}>Volver a entrar</Link>
        </div>
      </form>
    </AuthLayout>
  )
}
