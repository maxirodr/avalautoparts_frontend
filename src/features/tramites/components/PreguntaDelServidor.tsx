import { ConfirmationRequiredError } from '@/shared/api/apiErrors'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'

interface PreguntaDelServidorProps {
  error: Error | null
  pending: boolean
  onConfirm: () => void
  onClose: () => void
}

/** Cuando el servidor pregunta antes de seguir: muestra su motivo y, con el sí, se repite confirmado. */
export function PreguntaDelServidor(props: PreguntaDelServidorProps) {
  if (!(props.error instanceof ConfirmationRequiredError)) return null
  return (
    <Dialog title="Antes de seguir" description={props.error.message} onClose={props.onClose}>
      <div className="dialog__actions">
        <Button className="button--primary" disabled={props.pending} onClick={props.onConfirm}>
          Sí, seguir
        </Button>
      </div>
    </Dialog>
  )
}
