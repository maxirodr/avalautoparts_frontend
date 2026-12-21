import { ForbiddenError } from '@/shared/api/apiErrors'
import { ErrorState } from './ErrorState'
import { NoPermissionState } from './NoPermissionState'

interface QueryProblemProps {
  error: Error
  onRetry: () => void
}

/** Una consulta que falló: «sin permiso» si el servidor la prohibió; si no, el error con reintento. */
export function QueryProblem({ error, onRetry }: QueryProblemProps) {
  if (error instanceof ForbiddenError) return <NoPermissionState />
  return <ErrorState message={error.message} onRetry={onRetry} />
}
