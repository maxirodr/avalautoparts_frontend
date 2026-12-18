import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router'
import { useSessionActions } from '@/app/permissions/SessionActionsContext'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { login } from '../api/identidadApi'
import type { Sucursal } from '../api/perfilSchema'
import { loginSchema, type LoginValues } from '../schemas/loginSchema'
import { RUTA_INICIO, RUTA_OLVIDE } from '../session/navegacionDeSesion'
import { perfilQueryKey } from '../session/perfilQuery'
import { leerUltimaSucursal, recordarSucursal } from '../session/ultimaSucursal'
import { showServerError } from './serverError'

interface LoginFormProps {
  sucursales: readonly Sucursal[]
  /** A dónde volver después de entrar. */
  destino: string | undefined
}

function sucursalRecordada(sucursales: readonly Sucursal[]): string {
  const ultima = leerUltimaSucursal()
  return sucursales.some((sucursal) => sucursal.uuid === ultima) && ultima !== null ? ultima : ''
}

export function LoginForm({ sucursales, destino }: LoginFormProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { signIn } = useSessionActions()
  const form = useZodForm(loginSchema, {
    defaultValues: { usuario: '', password: '', sucursal: sucursalRecordada(sucursales) },
  })
  const { errors } = form.formState

  const entrar = useMutation({
    mutationFn: login,
    onSuccess: async ({ data }, credenciales) => {
      queryClient.setQueryData(perfilQueryKey, data)
      recordarSucursal(credenciales.sucursal)
      signIn(data.permisos)
      await navigate(destino ?? RUTA_INICIO, { replace: true })
    },
    onError: (error) => {
      showServerError(error, form.setError, ['usuario', 'password', 'sucursal'])
    },
  })

  const onSubmit = form.handleSubmit((values: LoginValues) => {
    entrar.mutate(values)
  })

  return (
    <form className="auth__form" noValidate onSubmit={(event) => void onSubmit(event)}>
      <TextField
        label="Usuario"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.usuario?.message}
        {...form.register('usuario')}
      />
      <TextField
        label="Contraseña"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...form.register('password')}
      />
      <SelectField
        label="Sucursal"
        placeholder="Elegí la sucursal"
        options={sucursales.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
        error={errors.sucursal?.message}
        {...form.register('sucursal')}
      />
      <FormMessage message={errors.root?.server?.message} />
      <Button
        type="submit"
        className="button--primary button--block button--large"
        disabled={entrar.isPending}
      >
        {entrar.isPending ? 'Entrando…' : 'Entrar'}
      </Button>
      <div className="auth__links">
        <Link to={RUTA_OLVIDE}>Olvidé mi contraseña</Link>
        <span>La sucursal se puede cambiar sin volver a entrar</span>
      </div>
    </form>
  )
}
