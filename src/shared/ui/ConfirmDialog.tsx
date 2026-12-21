import { Button } from './Button'
import { Dialog } from './Dialog'
import { FormMessage } from './FormMessage'

interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  pending: boolean
  error: string | undefined
  onConfirm: () => void
  onClose: () => void
}

/** Pregunta antes de algo que afecta a otra persona o cuesta deshacer. */
export function ConfirmDialog(props: ConfirmDialogProps) {
  return (
    <Dialog title={props.title} description={props.description} onClose={props.onClose}>
      <FormMessage message={props.error} />
      <div className="dialog__actions">
        <Button className="button--danger" disabled={props.pending} onClick={props.onConfirm}>
          {props.confirmLabel}
        </Button>
      </div>
    </Dialog>
  )
}
