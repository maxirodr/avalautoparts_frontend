import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { registrarFaltante } from './faltantesApi'
import '../deposito/deposito.css'
import './faltantes.css'

const esquema = z.object({
  motivo: z
    .string()
    .trim()
    .min(1, 'Contá qué pasó: dónde la buscaste y no estaba.')
    .max(200, 'Hasta 200 letras.'),
})

/**
 * «Registrar un faltante» (§6.4), desde la ficha de la pieza y pensado para el celular: el motivo y, si se puede,
 * una foto del lugar vacío. No mueve la pieza: queda en el control de faltantes para que supervisión lo resuelva.
 */
export function RegistrarFaltante({ pieza }: { pieza: string }) {
  const [abierto, setAbierto] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  return (
    <div className="registrar-faltante">
      <FormMessage tone="success" message={aviso} />
      <Button
        className="button--large"
        onClick={() => {
          setAviso(null)
          setAbierto(true)
        }}
      >
        Registrar un faltante
      </Button>
      {abierto ? (
        <RegistrarFaltanteDialog
          pieza={pieza}
          onListo={(mensaje) => {
            setAviso(mensaje ?? 'Quedó registrado en el control de faltantes.')
            setAbierto(false)
          }}
          onClose={() => {
            setAbierto(false)
          }}
        />
      ) : null}
    </div>
  )
}

interface RegistrarFaltanteDialogProps {
  pieza: string
  onListo: (mensaje: string | null) => void
  onClose: () => void
}

function RegistrarFaltanteDialog({ pieza, onListo, onClose }: RegistrarFaltanteDialogProps) {
  const [uuid] = useState(() => crypto.randomUUID())
  const [foto, setFoto] = useState<File | null>(null)
  const form = useZodForm(esquema, { defaultValues: { motivo: '' } })
  const { errors } = form.formState
  const registrar = useMutation({
    mutationFn: ({ motivo }: z.output<typeof esquema>) =>
      registrarFaltante(uuid, pieza, motivo, foto),
    onSuccess: ({ message }) => {
      onListo(message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['motivo'])
    },
  })
  return (
    <Dialog
      title="Registrar un faltante"
      description="La pieza no está donde dice el sistema. Queda anotado con tu nombre para que supervisión lo resuelva; la pieza no se mueve."
      onClose={onClose}
    >
      <form
        className="dialog__form"
        noValidate
        onSubmit={(event) => {
          void form.handleSubmit((datos) => {
            registrar.mutate(datos)
          })(event)
        }}
      >
        <TextAreaField
          label="Qué pasó"
          hint="Dónde la buscaste y no estaba."
          rows={3}
          error={errors.motivo?.message}
          {...form.register('motivo')}
        />
        <label className="button foto-de-deposito">
          {foto === null ? 'Sacar una foto (opcional)' : 'Cambiar la foto'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            aria-label={foto === null ? 'Sacar una foto (opcional)' : 'Cambiar la foto'}
            onChange={(event) => {
              setFoto(event.target.files?.[0] ?? null)
            }}
          />
        </label>
        <FormMessage
          tone="info"
          message={foto === null ? undefined : `Va con la foto ${foto.name}.`}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button
            type="submit"
            className="button--primary button--large"
            disabled={registrar.isPending}
          >
            {registrar.isPending ? 'Registrando…' : 'Registrar el faltante'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
