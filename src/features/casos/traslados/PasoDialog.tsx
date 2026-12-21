import { z } from 'zod'
import type { ApiSuccess } from '@/shared/api/envelope'
import { conHoraArgentina } from '@/shared/format/fecha'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { Paso } from '../api/trasladosApi'
import { useMover } from './useTraslados'

interface PasoDialogProps {
  paso: Paso
  /** Qué se mueve: «el tramo a La Loma», «la batea 3». */
  que: string
  mover: (paso: Paso, fecha: string | null) => Promise<ApiSuccess<unknown>>
  onClose: () => void
  onDone: (mensaje: string) => void
}

const cuandoSchema = z.object({ fecha: z.string() })

/** Registrar que salió o que llegó (ahora, o cuando pasó de verdad), o cancelar lo que no salió. */
export function PasoDialog({ paso, que, mover, onClose, onDone }: PasoDialogProps) {
  const form = useZodForm(cuandoSchema, { defaultValues: { fecha: '' } })
  const registrar = useMover((fecha: string | null) => mover(paso, fecha))
  const mandar = (fecha: string | null) => {
    registrar.mutate(fecha, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Quedó registrado.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['fecha'])
      },
    })
  }
  if (paso === 'cancelar') {
    return (
      <ConfirmDialog
        title={`Cancelar ${que}`}
        description="Todavía no salió: queda cancelado y se puede emitir otro."
        confirmLabel="Sí, cancelar"
        pending={registrar.isPending}
        error={registrar.error?.message}
        onConfirm={() => {
          mandar(null)
        }}
        onClose={onClose}
      />
    )
  }
  const { errors } = form.formState
  const onSubmit = form.handleSubmit(({ fecha }) => {
    mandar(fecha === '' ? null : conHoraArgentina(fecha))
  })
  return (
    <Dialog title={paso === 'salida' ? `Salió ${que}` : `Llegó ${que}`} onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Cuándo"
          type="datetime-local"
          hint="Si queda vacío, ahora."
          error={errors.fecha?.message}
          {...form.register('fecha')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={registrar.isPending}>
            {paso === 'salida' ? 'Registrar la salida' : 'Registrar la llegada'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
