import { hashKey, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSessionActions } from '@/app/permissions/SessionActionsContext'
import { ValidationError } from '@/shared/api/apiErrors'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { CELULAR, useMediaQuery } from '@/shared/ui/useMediaQuery'
import { login } from '../api/identidadApi'
import type { Sucursal } from '../api/perfilSchema'
import { rutaDeApertura } from '../inicio/destinosDeInicio'
import { inicioQueryOptions } from '../inicio/inicioApi'
import { loginSchema, type LoginValues } from '../schemas/loginSchema'
import { RUTA_OLVIDE } from '../session/navegacionDeSesion'
import { perfilQueryKey } from '../session/perfilQuery'
import { leerUltimaSucursal, recordarSucursal } from '../session/ultimaSucursal'
import { SucursalDelEquipo } from './SucursalDelEquipo'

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
  const esCelular = useMediaQuery(CELULAR)
  const [cambiando, setCambiando] = useState(false)
  const recordada = sucursales.find(({ uuid }) => uuid === sucursalRecordada(sucursales))
  const muestraRecordada = esCelular && recordada !== undefined && !cambiando

  const entrar = useMutation({
    mutationFn: login,
    onSuccess: async ({ data }, credenciales) => {
      // Lo que quedó de quien usó antes este equipo no puede verlo quien entra ahora.
      queryClient.removeQueries({
        type: 'inactive',
        predicate: ({ queryHash }) => queryHash !== hashKey(perfilQueryKey),
      })
      recordarSucursal(credenciales.sucursal)
      // Cada uno abre en la pantalla de su trabajo. Si no se pudo saber cuál, en el inicio.
      const inicio = await queryClient.query(inicioQueryOptions).catch(() => undefined)
      // Recién ahora: guardar el perfil ya abre la sesión, y desde ahí la persona puede navegar.
      queryClient.setQueryData(perfilQueryKey, data)
      signIn(data.permisos)
      await navigate(destino ?? rutaDeApertura(inicio), { replace: true })
    },
    onError: (error) => {
      // Si la rechazada es la sucursal, tiene que poder elegir otra.
      if (error instanceof ValidationError && 'sucursal' in error.fieldErrors) setCambiando(true)
      showServerError(error, form.setError, ['usuario', 'password', 'sucursal'])
    },
  })

  const onSubmit = form.handleSubmit((values: LoginValues) => {
    entrar.mutate(values)
  })

  return (
    <form className="auth__form" noValidate onSubmit={(event) => void onSubmit(event)}>
      {muestraRecordada ? (
        <SucursalDelEquipo
          nombre={recordada.nombre}
          onCambiar={() => {
            setCambiando(true)
          }}
        />
      ) : null}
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
      {muestraRecordada ? null : (
        <SelectField
          label="Sucursal"
          placeholder="Elegí la sucursal"
          options={sucursales.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
          error={errors.sucursal?.message}
          {...form.register('sucursal')}
        />
      )}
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
