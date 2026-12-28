import { z } from 'zod'
import type { ApiSuccess } from '@/shared/api/envelope'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import type { FichaDelCaso } from '../api/fichaApi'
import { useCambiarCaso } from '../useCasos'

const MOTIVO_MAX = 255
const motivoSchema = z.string().trim().max(MOTIVO_MAX, `Puede tener hasta ${MOTIVO_MAX} letras.`)
const obligatorio = z.object({ motivo: motivoSchema.min(1, 'Escribí el motivo.') })
const opcional = z.object({ motivo: motivoSchema })

export interface PedidoConMotivo {
  titulo: string
  descripcion: string
  accion: string
  motivoOpcional?: boolean
  mandar: (caso: string, motivo: string) => Promise<ApiSuccess<FichaDelCaso>>
}

interface MotivoDialogProps {
  caso: string
  pedido: PedidoConMotivo
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Lo que se sale del recorrido normal siempre queda con su motivo. */
export function MotivoDialog({ caso, pedido, onClose, onDone }: MotivoDialogProps) {
  const esOpcional = pedido.motivoOpcional === true
  const form = useZodForm(esOpcional ? opcional : obligatorio, { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const cambiar = useCambiarCaso((motivo: string) => pedido.mandar(caso, motivo))
  const onSubmit = form.handleSubmit(({ motivo }) => {
    cambiar.mutate(motivo, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Quedó registrado.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['motivo'])
      },
    })
  })

  return (
    <Dialog title={pedido.titulo} description={pedido.descripcion} onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextAreaField
          label={esOpcional ? 'Motivo (opcional)' : 'Motivo'}
          rows={3}
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={cambiar.isPending}>
            {cambiar.isPending ? 'Guardando…' : pedido.accion}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
