import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { TextField } from '@/shared/ui/TextField'
import { pedirUrgente } from '../api/bandejaApi'
import '../components/tramites.css'

const pedidoSchema = z.object({
  rp: z
    .string()
    .trim()
    .regex(/^[1-9]\d{0,8}$/, 'Escribí el RP, solo con números.')
    .transform(Number),
  motivo: z.string().trim().max(255, 'Puede tener hasta 255 letras.'),
})

/** El vendedor le pide a administración que apure un trámite (§6.3), sin llamar por teléfono. */
export function PedirUrgentePage() {
  const [mensaje, setMensaje] = useState<string | null>(null)
  const form = useZodForm(pedidoSchema, { defaultValues: { rp: '', motivo: '' } })
  const { errors } = form.formState
  const pedir = useMutation({ mutationFn: pedirUrgente })
  const onSubmit = form.handleSubmit((pedido) => {
    setMensaje(null)
    pedir.mutate(pedido, {
      onSuccess: ({ message }) => {
        setMensaje(message)
        form.reset()
      },
      onError: (error) => {
        showServerError(error, form.setError, ['rp', 'motivo'])
      },
    })
  })

  return (
    <Screen
      title="Pedir un trámite urgente"
      lead="Administración recibe el aviso, y cuando el trámite esté finalizado te llega a vos"
    >
      <form className="tramite-panel" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="RP del vehículo"
          inputMode="numeric"
          autoComplete="off"
          error={errors.rp?.message}
          {...form.register('rp')}
        />
        <TextField
          label="Por qué es urgente (opcional)"
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <FormMessage tone="success" message={mensaje} />
        <div className="tramite-acciones">
          <Button type="submit" className="button--primary" disabled={pedir.isPending}>
            {pedir.isPending ? 'Avisando…' : 'Pedir urgente'}
          </Button>
        </div>
      </form>
    </Screen>
  )
}
