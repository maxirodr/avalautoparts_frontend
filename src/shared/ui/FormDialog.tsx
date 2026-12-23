import type { ReactNode } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { FormMessage } from './FormMessage'

interface FormDialogProps {
  title: string
  description?: string
  /** El mensaje general del servidor (`root.server`). */
  error: string | undefined
  pending: boolean
  onSubmit: () => Promise<void>
  onClose: () => void
  /** Los campos. */
  children: ReactNode
}

/** Una carga corta en una ventana: campos, mensaje del servidor y «Guardar». */
export function FormDialog(props: FormDialogProps) {
  const { title, description, error, pending, onSubmit, onClose, children } = props
  return (
    <Dialog title={title} onClose={onClose} {...(description === undefined ? {} : { description })}>
      <form
        className="dialog__form"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void onSubmit()
        }}
      >
        {children}
        <FormMessage message={error} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
