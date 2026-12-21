import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { MOTIVO_MAX, type Autorizacion, type Respuesta } from './autorizacionesApi'
import { useResolver } from './useAutorizaciones'

const motivo = z.string().trim().max(MOTIVO_MAX, 'El motivo puede tener hasta 500 letras.')

const TEXTOS = {
  aprobar: {
    titulo: 'Autorizar el pedido',
    explicacion: 'Se aplica en el momento en que lo autorizás.',
    motivo: 'Comentario (opcional)',
    boton: 'Autorizar',
    clase: 'button--primary',
    schema: z.object({ motivo }),
  },
  rechazar: {
    titulo: 'Rechazar el pedido',
    explicacion: 'No se aplica nada. El motivo le llega a quien lo pidió.',
    motivo: 'Motivo',
    boton: 'Rechazar',
    clase: 'button--danger',
    schema: z.object({
      motivo: motivo.min(1, 'Contá por qué lo rechazás: le llega a quien lo pidió.'),
    }),
  },
} as const

interface ResolverDialogProps {
  autorizacion: Autorizacion
  respuesta: Respuesta
  onClose: () => void
  onDone: (message: string) => void
}

export function ResolverDialog(props: ResolverDialogProps) {
  const { autorizacion, respuesta, onClose, onDone } = props
  const textos = TEXTOS[respuesta]
  const form = useZodForm(textos.schema, { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const resolver = useResolver(autorizacion.uuid)
  const onSubmit = form.handleSubmit((values) => {
    resolver.mutate(
      { respuesta, motivo: values.motivo },
      {
        onSuccess: ({ message }) => {
          onDone(message ?? 'Se guardó tu respuesta.')
        },
        onError: (error) => {
          showServerError(error, form.setError, ['motivo'])
        },
      },
    )
  })

  return (
    <Dialog title={textos.titulo} description={textos.explicacion} onClose={onClose}>
      <p>
        <strong>{autorizacion.resumen}</strong>
      </p>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextAreaField
          label={textos.motivo}
          rows={3}
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className={textos.clase} disabled={resolver.isPending}>
            {resolver.isPending ? 'Guardando…' : textos.boton}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
