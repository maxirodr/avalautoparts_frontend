import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useLocation } from 'react-router'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import { ErrorState } from '@/shared/ui/states/ErrorState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { fetchSucursales } from '../api/identidadApi'
import { AuthLayout } from '../components/AuthLayout'
import { LoginForm } from '../components/LoginForm'
import { rutaDeApertura } from '../inicio/destinosDeInicio'
import { inicioQueryOptions } from '../inicio/inicioApi'
import { leerEstadoDeEntrada } from '../session/navegacionDeSesion'

function avisoDeBorradores(cantidad: number | undefined): string | null {
  if (cantidad === undefined || cantidad === 0) return null
  const cuantos = cantidad === 1 ? 'Quedó 1 borrador' : `Quedaron ${cantidad} borradores`
  return `${cuantos} sin subir: está guardado en este equipo y se sube cuando vuelvas a entrar.`
}

export function LoginPage() {
  const session = useSessionState()
  const estado = leerEstadoDeEntrada(useLocation().state)
  const queryClient = useQueryClient()
  const sucursales = useQuery({
    queryKey: ['identidad', 'sucursales'],
    queryFn: async () => (await fetchSucursales()).data,
    staleTime: Infinity,
  })

  if (session.status === 'loading') return <LoadingState />
  if (session.status === 'authenticated' && estado.saliendo !== true) {
    const apertura = rutaDeApertura(queryClient.getQueryData(inicioQueryOptions.queryKey))
    return <Navigate to={estado.desde ?? apertura} replace />
  }

  return (
    <AuthLayout title="Entrar" subtitle="Con el usuario que te dio el administrador">
      <FormMessage message={session.status === 'anonymous' ? session.motivo : null} />
      <FormMessage tone="info" message={avisoDeBorradores(estado.borradoresSinSubir)} />
      {sucursales.isPending ? <LoadingState label="Cargando las sucursales…" /> : null}
      {sucursales.isError ? (
        <ErrorState
          message={sucursales.error.message}
          onRetry={() => {
            void sucursales.refetch()
          }}
        />
      ) : null}
      {sucursales.isSuccess ? (
        <LoginForm sucursales={sucursales.data} destino={estado.desde} />
      ) : null}
    </AuthLayout>
  )
}
