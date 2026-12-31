import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { nuevoUuid } from '@/shared/offline/uuid'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { crearConsulta, type Consulta } from '../api/consultasApi'

const esquema = z.object({
  texto: z
    .string()
    .trim()
    .min(1, 'Escribí la consulta.')
    .max(1000, 'La consulta puede tener hasta 1000 caracteres.'),
})

interface ConsultarAlBuscadorDialogProps {
  caso: string
  pieza: { uuid: string; catalogo_uuid: string; descripcion: string | null }
  onEnviada: (consulta: Consulta) => void
  onClose: () => void
}

/** La consulta al buscador (§6.5): le llega al del lugar donde está el vehículo, sin elegir a quién. */
export function ConsultarAlBuscadorDialog(props: ConsultarAlBuscadorDialogProps) {
  const { caso, pieza, onEnviada, onClose } = props
  const [uuid] = useState(() => nuevoUuid())
  const form = useZodForm(esquema, { defaultValues: { texto: '' } })
  const { errors } = form.formState
  const enviar = useMutation({
    mutationFn: ({ texto }: z.output<typeof esquema>) =>
      crearConsulta({
        uuid,
        caso_uuid: caso,
        pieza_catalogo_uuid: pieza.catalogo_uuid,
        pieza_uuid: pieza.uuid,
        texto,
      }),
    onSuccess: ({ data }) => {
      onEnviada(data)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['texto'])
    },
  })
  return (
    <Dialog
      title="Consultar al buscador"
      description={`${pieza.descripcion ?? 'La pieza'}: le llega al buscador del lugar donde está el vehículo. Te avisamos cuando responda.`}
      onClose={onClose}
    >
      <form
        className="dialog__form"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit((datos) => {
            enviar.mutate(datos)
          })(event)
        }}
      >
        <TextAreaField
          label="Tu consulta"
          hint="Qué necesitás saber: si está, en qué estado, qué le falta."
          rows={3}
          error={errors.texto?.message}
          {...form.register('texto')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button
            type="submit"
            className="button--primary button--large"
            disabled={enviar.isPending}
          >
            {enviar.isPending ? 'Enviando…' : 'Enviar la consulta'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
