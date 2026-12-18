import { Link } from 'react-router'
import { EmptyState } from '@/shared/ui/states/EmptyState'

export function NotFoundPage() {
  return (
    <EmptyState
      title="No encontramos esta pantalla"
      description="Puede que la dirección esté mal escrita o que la pantalla ya no exista."
      action={<Link to="/">Volver al inicio</Link>}
    />
  )
}
