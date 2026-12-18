import { isRouteErrorResponse, useRouteError } from 'react-router'
import { ErrorState } from '@/shared/ui/states/ErrorState'

function describeError(error: unknown): string {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`
  if (error instanceof Error) return error.message
  return 'Error desconocido.'
}

export function RouteErrorBoundary() {
  const error = useRouteError()
  return (
    <ErrorState
      message={describeError(error)}
      onRetry={() => {
        window.location.reload()
      }}
    />
  )
}
