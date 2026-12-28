import { FormProvider } from 'react-hook-form'
import { z } from 'zod'
import { useOpcionesDeCasos } from '@/features/casos/useCasos'
import { centavosDe, importeEditable } from '@/shared/format/dinero'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { registrar, type Expediente, type Valor } from '../api/casos08Api'
import { useRegistrar } from '../useCasos08'

const importe = z
  .string()
  .trim()
  .refine((texto) => texto === '' || centavosDe(texto) !== null, {
    error: 'Escribí el importe así: 320.000,50',
  })
const datosSchema = z.object({
  factura: z.enum(['no_se_sabe', 'si', 'no']),
  registro: z.string().trim().max(80),
  provincia_id: z.string(),
  ente: z.string(),
  tipo_gestion: z.string().trim().max(20),
  deuda_patentes: importe,
  deuda_multas: importe,
})
type Datos = z.infer<typeof datosSchema>

const oNull = (texto: string) => (texto === '' ? null : texto)
const pedido = ({ factura, provincia_id, ...datos }: Datos): Record<string, Valor> => ({
  lleva_factura: factura === 'no_se_sabe' ? null : factura === 'si',
  factura_determinada: factura !== 'no_se_sabe',
  registro: oNull(datos.registro),
  provincia_id: provincia_id === '' ? null : Number(provincia_id),
  ente: oNull(datos.ente),
  tipo_gestion: oNull(datos.tipo_gestion),
  deuda_patentes: centavosDe(datos.deuda_patentes),
  deuda_multas: centavosDe(datos.deuda_multas),
})

function facturaDe({ factura_determinada, lleva_factura }: Expediente): Datos['factura'] {
  if (!factura_determinada) return 'no_se_sabe'
  return lleva_factura === true ? 'si' : 'no'
}

interface DatosDeEntradaDialogProps {
  expediente: Expediente
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** De dónde viene el vehículo, con qué deuda y si lleva factura: de ahí sale el camino que toma. */
export function DatosDeEntradaDialog(props: DatosDeEntradaDialogProps) {
  const { expediente, onClose, onDone } = props
  const { uuid } = expediente.caso
  const opciones = useOpcionesDeCasos()
  const form = useZodForm(datosSchema, {
    defaultValues: {
      factura: facturaDe(expediente),
      registro: expediente.registro ?? '',
      provincia_id: String(expediente.provincia_id ?? ''),
      ente: expediente.ente?.valor ?? '',
      tipo_gestion: expediente.tipo_gestion ?? '',
      deuda_patentes: importeEditable(expediente.deuda_patentes),
      deuda_multas: importeEditable(expediente.deuda_multas),
    },
  })
  const { errors } = form.formState
  const guardar = useRegistrar(uuid, (datos: Datos) =>
    registrar(uuid, { parte: 'datos', method: 'PUT', valores: pedido(datos) }),
  )
  const onSubmit = form.handleSubmit((datos) => {
    guardar.mutate(datos, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Los datos quedaron guardados.')
      },
      onError: (error) => {
        const campos = ['registro', 'provincia_id', 'ente', 'tipo_gestion'] as const
        showServerError(error, form.setError, campos)
      },
    })
  })

  return (
    <Dialog title="Datos de entrada" onClose={onClose}>
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <SelectField
            label="¿Lleva factura?"
            options={[
              { value: 'no_se_sabe', label: 'Todavía no está determinado' },
              { value: 'si', label: 'Sí, el que lo vende factura' },
              { value: 'no', label: 'No, el que lo vende no puede facturar' },
            ]}
            {...form.register('factura')}
          />
          <TextField
            label="Registro donde está radicado"
            error={errors.registro?.message}
            {...form.register('registro')}
          />
          <SelectField
            label="Provincia"
            placeholder="Elegí la provincia"
            disabled={opciones.data === undefined}
            options={(opciones.data?.provincias ?? []).map(({ id, nombre }) => ({
              value: String(id),
              label: nombre,
            }))}
            error={errors.provincia_id?.message ?? opciones.error?.message}
            {...form.register('provincia_id')}
          />
          <SelectField
            label="Quién cobra la patente"
            placeholder="Elegí el ente"
            options={[
              { value: 'provincia', label: 'Provincia' },
              { value: 'municipio', label: 'Municipalidad' },
            ]}
            error={errors.ente?.message}
            {...form.register('ente')}
          />
          <TextField
            label="Tipo de gestión"
            error={errors.tipo_gestion?.message}
            {...form.register('tipo_gestion')}
          />
          <TextField
            label="Deuda de patentes con la que se toma"
            inputMode="decimal"
            error={errors.deuda_patentes?.message}
            {...form.register('deuda_patentes')}
          />
          <TextField
            label="Deuda de multas con la que se toma"
            inputMode="decimal"
            error={errors.deuda_multas?.message}
            {...form.register('deuda_multas')}
          />
          <FormMessage message={errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={guardar.isPending}>
              {guardar.isPending ? 'Guardando…' : 'Guardar'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
