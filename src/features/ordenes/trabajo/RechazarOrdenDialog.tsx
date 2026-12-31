import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { rechazarOrden, type MotivoDeRechazo, type Orden } from '../api/ordenesApi'
import { SacarFoto } from '../consultas/SacarFoto'
import { dondeEsta, haceCuanto, nombreDeLaPieza } from '../textos'

const MOTIVOS: readonly { value: MotivoDeRechazo; label: string }[] = [
  { value: 'rota', label: 'La pieza estaba rota' },
  { value: 'no_era', label: 'No era la pieza pedida' },
  { value: 'no_esta', label: 'No está en el vehículo' },
  { value: 'otro', label: 'Otro motivo' },
]

const esquema = z
  .object({
    motivo: z.enum(['rota', 'no_era', 'no_esta', 'otro'], 'Elegí el motivo del rechazo.'),
    comentario: z.string().trim().max(500, 'El comentario puede tener hasta 500 caracteres.'),
  })
  .refine(({ motivo, comentario }) => motivo !== 'otro' || comentario !== '', {
    path: ['comentario'],
    error: 'Contá el motivo del rechazo.',
  })

interface RechazarOrdenDialogProps {
  orden: Orden
  onRechazada: (orden: Orden, mensaje: string | null) => void
  onClose: () => void
}

/** El rechazo con motivo (§6.5): nunca sin decir por qué; la foto ayuda y es opcional. */
export function RechazarOrdenDialog({ orden, onRechazada, onClose }: RechazarOrdenDialogProps) {
  const [foto, setFoto] = useState<File | null>(null)
  const form = useZodForm(esquema, { defaultValues: { comentario: '' } })
  const { errors } = form.formState
  const rechazar = useMutation({
    mutationFn: (datos: z.output<typeof esquema>) => rechazarOrden(orden.uuid, { ...datos, foto }),
    onSuccess: ({ data, message }) => {
      onRechazada(data, message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['motivo', 'comentario'])
    },
  })
  const rp = orden.vehiculo?.rp ?? null
  return (
    <Dialog
      title="Rechazar la orden"
      description={`${rp === null ? '' : `RP ${rp} · `}${nombreDeLaPieza(orden.pieza)} · ${dondeEsta(orden.vehiculo, orden.ubicacion)} · pedida hace ${haceCuanto(orden.pedida_at)}`}
      closeLabel="Volver"
      onClose={onClose}
    >
      <form
        className="dialog__form"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit((datos) => {
            rechazar.mutate(datos)
          })(event)
        }}
      >
        <fieldset className="rechazo__motivos" aria-describedby="rechazo-motivo-error">
          <legend className="field__label">Por qué no se puede hacer (obligatorio)</legend>
          {MOTIVOS.map(({ value, label }) => (
            <label key={value} className="rechazo__motivo">
              <input type="radio" value={value} {...form.register('motivo')} />
              {label}
            </label>
          ))}
          {errors.motivo === undefined ? null : (
            <p id="rechazo-motivo-error" className="field__error">
              {errors.motivo.message}
            </p>
          )}
        </fieldset>
        <TextAreaField
          label="Comentario"
          hint="Obligatorio si elegís «Otro motivo»."
          rows={2}
          error={errors.comentario?.message}
          {...form.register('comentario')}
        />
        <SacarFoto foto={foto} onChange={setFoto} />
        <p className="ordenes-aviso">
          Si el rechazo corrige el stock, esa corrección la aprueba un superior antes de aplicarse.
          Queda registrado, y el vendedor que pidió la orden recibe el aviso con el motivo.
        </p>
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button
            type="submit"
            className="button--danger button--large"
            disabled={rechazar.isPending}
          >
            {rechazar.isPending ? 'Rechazando…' : 'Rechazar la orden'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
