import { Button } from '@/shared/ui/Button'
import { ScreenState } from './ScreenState'

interface ErrorStateProps {
  /** El mensaje real del error: nunca se reemplaza por uno genérico. */
  message: string
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <ScreenState
      role="alert"
      title="Algo salió mal"
      description={message}
      action={onRetry === undefined ? undefined : <Button onClick={onRetry}>Reintentar</Button>}
    />
  )
}
