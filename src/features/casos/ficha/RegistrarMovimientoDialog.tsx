import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { conHoraArgentina } from '@/shared/format/fecha'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { registrarMovimiento, type MovimientoPedido } from '../api/excepcionesApi'
import { deOpciones } from '../componentes/opcionesDeLista'
import { useCambiarCaso, useOpcionesDeCasos } from '../useCasos'

const movimientoSchema = z.object({
  tipo: z.string().min(1, 'Elegí qué movimiento registrás.'),
  fecha: z.string(),
  comentario: z.string().trim().max(500, 'Puede tener hasta 500 letras.'),
})

interface RegistrarMovimientoDialogProps {
  caso: string
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Los movimientos que se cargan a mano; los demás los registran los traslados y el trámite. */
export function RegistrarMovimientoDialog(props: RegistrarMovimientoDialogProps) {
  const { caso, onClose, onDone } = props
  const opciones = useOpcionesDeCasos()
  const form = useZodForm(movimientoSchema, {
    defaultValues: { tipo: '', fecha: '', comentario: '' },
  })
  const { errors } = form.formState
  const registrar = useCambiarCaso((pedido: MovimientoPedido) => registrarMovimiento(caso, pedido))
  const { movimientos = [], movimientos_manuales: aMano = [] } = opciones.data ?? {}
  const onSubmit = form.handleSubmit(({ tipo, fecha, comentario }) => {
    registrar.mutate(
      {
        tipo,
        fecha: fecha === '' ? null : conHoraArgentina(fecha),
        comentario: comentario === '' ? null : comentario,
      },
      {
        onSuccess: ({ message }) => {
          onDone(message ?? 'El movimiento quedó registrado.')
        },
        onError: (error) => {
          showServerError(error, form.setError, ['tipo', 'fecha', 'comentario'])
        },
      },
    )
  })

  return (
    <Dialog
      title="Registrar un movimiento"
      description="Si la compañía tiene configurado el aviso, al tramitador le llega solo por correo."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <SelectField
          label="Qué pasó"
          placeholder="Elegí el movimiento"
          options={deOpciones(movimientos.filter(({ valor }) => aMano.includes(valor)))}
          error={errors.tipo?.message ?? opciones.error?.message}
          {...form.register('tipo')}
        />
        <TextField
          label="Cuándo"
          type="datetime-local"
          hint="Si queda vacío, ahora."
          error={errors.fecha?.message}
          {...form.register('fecha')}
        />
        <TextField
          label="Comentario (opcional)"
          error={errors.comentario?.message}
          {...form.register('comentario')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={registrar.isPending}>
            {registrar.isPending ? 'Guardando…' : 'Registrar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
