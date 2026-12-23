import { ForbiddenError, NotFoundError } from '@/shared/api/apiErrors'
import { ErrorState } from './ErrorState'
import { NoPermissionState } from './NoPermissionState'
import { ScreenState } from './ScreenState'

interface QueryProblemProps {
  error: Error
  onRetry: () => void
}

/** Una consulta que falló: «sin permiso» si el servidor la prohibió, «no lo encontramos» si no existe; si no, el error con reintento. */
export function QueryProblem({ error, onRetry }: QueryProblemProps) {
  if (error instanceof ForbiddenError) return <NoPermissionState />
  if (error instanceof NotFoundError) {
    return <ScreenState title="No lo encontramos" description={error.message} />
  }
  return <ErrorState message={error.message} onRetry={onRetry} />
}
