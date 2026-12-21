import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import { guardarTransporte, type Transporte } from '../api/trasladosApi'
import { correosDe, correosSchema } from '../companias/companiaSchemas'
import { useMover } from './useTraslados'

const transporteSchema = z.object({
  razon_social: z.string().trim().min(1, 'Escribí el nombre del transporte o la grúa.').max(160),
  de_quien: z.enum(['propio', 'tercero']),
  cuit: z.string().trim().max(20),
  emails: correosSchema,
  telefono: z.string().trim().max(40),
  direccion: z.string().trim().max(200),
  activo: z.boolean(),
})
type TransporteDelForm = z.infer<typeof transporteSchema>

const oNull = (texto: string) => (texto === '' ? null : texto)
const pedido = ({ de_quien, emails, ...datos }: TransporteDelForm) => ({
  razon_social: datos.razon_social,
  propio: de_quien === 'propio',
  cuit: oNull(datos.cuit),
  emails: correosDe(emails),
  telefono: oNull(datos.telefono),
  direccion: oNull(datos.direccion),
  activo: datos.activo,
})

interface TransporteDialogProps {
  /** `null`: uno nuevo. */
  transporte: Transporte | null
  onClose: () => void
  onDone: (mensaje: string) => void
}

export function TransporteDialog({ transporte, onClose, onDone }: TransporteDialogProps) {
  const form = useZodForm(transporteSchema, {
    defaultValues: {
      razon_social: transporte?.razon_social ?? '',
      de_quien: transporte?.propio === true ? 'propio' : 'tercero',
      cuit: transporte?.cuit ?? '',
      emails: (transporte?.emails ?? []).join('\n'),
      telefono: transporte?.telefono ?? '',
      direccion: transporte?.direccion ?? '',
      activo: transporte?.activo ?? true,
    },
  })
  const { errors } = form.formState
  const guardar = useMover((valores: TransporteDelForm) =>
    guardarTransporte(transporte?.uuid ?? null, pedido(valores)),
  )
  const onSubmit = form.handleSubmit((valores) => {
    guardar.mutate(valores, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Se guardaron los datos del transporte.')
      },
      onError: (error) => {
        const campos = ['razon_social', 'cuit', 'emails', 'telefono', 'direccion'] as const
        showServerError(error, form.setError, campos)
      },
    })
  })

  return (
    <Dialog
      title={transporte === null ? 'Sumar un transporte' : 'Datos del transporte'}
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Nombre o razón social"
          error={errors.razon_social?.message}
          {...form.register('razon_social')}
        />
        <SelectField
          label="De quién es"
          options={[
            { value: 'tercero', label: 'De un tercero' },
            { value: 'propio', label: 'Propio' },
          ]}
          {...form.register('de_quien')}
        />
        <TextField label="CUIT" error={errors.cuit?.message} {...form.register('cuit')} />
        <TextAreaField
          label="Correos"
          rows={2}
          hint="Uno por renglón."
          error={errors.emails?.message}
          {...form.register('emails')}
        />
        <TextField
          label="Teléfono"
          type="tel"
          error={errors.telefono?.message}
          {...form.register('telefono')}
        />
        <TextField
          label="Dirección"
          error={errors.direccion?.message}
          {...form.register('direccion')}
        />
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('activo')} />
          Se puede elegir en un traslado
        </label>
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
