import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { mandarMensaje, type Consulta } from '../api/consultasApi'
import { SacarFoto } from './SacarFoto'

const esquema = z.object({
  texto: z.string().trim().max(1000, 'El mensaje puede tener hasta 1000 caracteres.'),
})

interface ResponderConsultaProps {
  consulta: string
  /** Quien responde desde el predio manda la foto; el vendedor repregunta. */
  comoBuscador: boolean
  onEnviado: (consulta: Consulta, mensaje: string | null) => void
}

/** Un mensaje más en el hilo: texto, foto o las dos cosas. */
export function ResponderConsulta({ consulta, comoBuscador, onEnviado }: ResponderConsultaProps) {
  const [foto, setFoto] = useState<File | null>(null)
  const form = useZodForm(esquema, { defaultValues: { texto: '' } })
  const { errors } = form.formState
  const enviar = useMutation({
    mutationFn: ({ texto }: z.output<typeof esquema>) => mandarMensaje(consulta, texto, foto),
    onSuccess: ({ data, message }) => {
      form.reset()
      setFoto(null)
      onEnviado(data, message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['texto'])
    },
  })
  return (
    <form
      className="ordenes-form"
      noValidate
      aria-label={comoBuscador ? 'Responder la consulta' : 'Escribirle al buscador'}
      onSubmit={(event) => {
        void form.handleSubmit((datos) => {
          if (datos.texto === '' && foto === null) {
            form.setError('texto', { message: 'Escribí algo o mandá una foto.' })
            return
          }
          enviar.mutate(datos)
        })(event)
      }}
    >
      <TextAreaField
        label={comoBuscador ? 'Tu respuesta' : 'Tu mensaje'}
        hint={comoBuscador ? 'Si está, en qué estado y qué le falta.' : undefined}
        rows={3}
        error={errors.texto?.message}
        {...form.register('texto')}
      />
      <SacarFoto foto={foto} onChange={setFoto} label="Sacar una foto" />
      <FormMessage message={errors.root?.server?.message} />
      <Button type="submit" className="button--primary button--large" disabled={enviar.isPending}>
        {enviar.isPending ? 'Enviando…' : comoBuscador ? 'Responder' : 'Enviar'}
      </Button>
    </form>
  )
}
