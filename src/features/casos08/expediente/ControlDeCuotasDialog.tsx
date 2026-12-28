import { useFieldArray, useWatch } from 'react-hook-form'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { controlarExencion, type ControlDeCuotas, type Exencion } from '../api/casos08Api'
import { useRegistrar } from '../useCasos08'
import { centesimasDe } from './enCuotas'

const TIPOS = [
  { value: 'completa', label: 'Exenta completa' },
  { value: 'media', label: 'Exenta la mitad' },
  { value: 'parcial', label: 'Exenta una parte' },
]
const controlSchema = z.object({
  avisa_hasta: z
    .string()
    .trim()
    .refine((texto) => texto === '' || centesimasDe(texto) !== null, {
      error: 'Escribí cuántas cuotas, por ejemplo 7.',
    }),
  cuotas: z.array(
    z
      .object({
        cuota: z.string().trim().min(1, 'Escribí qué cuota es.').max(20),
        tipo: z.string(),
        parte: z.string().trim(),
      })
      .refine(({ tipo, parte }) => tipo !== 'parcial' || /^[1-9]\d?$/.test(parte), {
        path: ['parte'],
        error: 'Escribí el porcentaje, de 1 a 99.',
      }),
  ),
})
type Control = z.infer<typeof controlSchema>

const pedido = ({ avisa_hasta, cuotas }: Control): ControlDeCuotas => ({
  avisa_hasta_centesimas: avisa_hasta === '' ? null : centesimasDe(avisa_hasta),
  cuotas: cuotas.map(({ cuota, tipo, parte }) => ({
    cuota,
    tipo,
    centesimas: tipo === 'parcial' ? Number(parte) : null,
  })),
})

interface ControlDeCuotasDialogProps {
  caso: string
  exencion: Exencion
  onClose: () => void
  onDone: (mensaje: string) => void
}

/** Cuota por cuota, qué parte quedó exenta. Cuánto tiene que sumar lo define la empresa, no el sistema. */
export function ControlDeCuotasDialog(props: ControlDeCuotasDialogProps) {
  const { caso, exencion, onClose, onDone } = props
  const { avisa_hasta_propio, avisa_hasta_centesimas: avisa } = exencion
  const form = useZodForm(controlSchema, {
    defaultValues: {
      avisa_hasta:
        avisa_hasta_propio && avisa !== null ? String(avisa / 100).replace('.', ',') : '',
      cuotas: exencion.cuotas.map(({ cuota, tipo, centesimas }) => ({
        cuota,
        tipo: tipo.valor,
        parte: tipo.valor === 'parcial' ? String(centesimas) : '',
      })),
    },
  })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'cuotas' })
  const cargadas = useWatch({ control: form.control, name: 'cuotas' })
  const { errors } = form.formState
  const guardar = useRegistrar(caso, (control: Control) => controlarExencion(caso, pedido(control)))
  const onSubmit = form.handleSubmit((control) => {
    guardar.mutate(control, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'El control quedó guardado.')
      },
      onError: (error) => {
        showServerError(error, form.setError, [])
      },
    })
  })

  return (
    <Dialog
      title="Controlar las cuotas de la exención"
      description="Anotá cada cuota como figura en el ente y qué parte quedó exenta."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        {fields.map(({ id }, i) => (
          <fieldset key={id} className="casos-grupo">
            <legend>Cuota {i + 1}</legend>
            <TextField
              label="Cuál"
              hint="Por ejemplo, 3/2026."
              error={errors.cuotas?.[i]?.cuota?.message}
              {...form.register(`cuotas.${i}.cuota`)}
            />
            <SelectField label="Qué parte" options={TIPOS} {...form.register(`cuotas.${i}.tipo`)} />
            {cargadas[i]?.tipo === 'parcial' ? (
              <TextField
                label="Porcentaje exento"
                inputMode="numeric"
                error={errors.cuotas?.[i]?.parte?.message}
                {...form.register(`cuotas.${i}.parte`)}
              />
            ) : null}
            <Button
              aria-label={`Sacar la cuota ${i + 1}`}
              onClick={() => {
                remove(i)
              }}
            >
              Sacar
            </Button>
          </fieldset>
        ))}
        <Button
          onClick={() => {
            append({ cuota: '', tipo: 'completa', parte: '' })
          }}
        >
          Sumar una cuota
        </Button>
        <TextField
          label="Avisar si suman hasta (opcional)"
          inputMode="decimal"
          hint="En cuotas. Vacío, vale el general de los parámetros."
          error={errors.avisa_hasta?.message}
          {...form.register('avisa_hasta')}
        />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={guardar.isPending}>
            {guardar.isPending ? 'Guardando…' : 'Guardar el control'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
