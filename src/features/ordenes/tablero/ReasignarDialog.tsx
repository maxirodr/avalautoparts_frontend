import { useMutation, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { FormDialog } from '@/shared/ui/FormDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { fetchPersonasQueDesarman, reasignarOrden, type Orden } from '../api/ordenesApi'
import { nombreDeLaPieza } from '../textos'

const esquema = z.object({ persona_uuid: z.string() })

interface ReasignarDialogProps {
  orden: Orden
  onReasignada: (mensaje: string | null) => void
  onClose: () => void
}

/** Pasarle una orden trabada a otra persona, o devolverla al equipo. */
export function ReasignarDialog({ orden, onReasignada, onClose }: ReasignarDialogProps) {
  const form = useZodForm(esquema, {
    defaultValues: { persona_uuid: orden.dirigida_a?.uuid ?? '' },
  })
  const personas = useQuery({
    queryKey: ['ordenes', 'personas-que-desarman'],
    queryFn: async () => (await fetchPersonasQueDesarman()).data,
  })
  const reasignar = useMutation({
    mutationFn: ({ persona_uuid }: z.output<typeof esquema>) =>
      reasignarOrden(orden.uuid, persona_uuid === '' ? null : persona_uuid),
    onSuccess: ({ message }) => {
      onReasignada(message)
    },
    onError: (error) => {
      showServerError(error, form.setError, ['persona_uuid'])
    },
  })
  const { errors } = form.formState
  const rp = orden.vehiculo?.rp ?? null
  return (
    <FormDialog
      title="Reasignar la orden"
      description={`${rp === null ? '' : `RP ${rp} · `}${nombreDeLaPieza(orden.pieza)}. Quien la recibe se entera por un aviso.`}
      error={errors.root?.server?.message}
      pending={reasignar.isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit((datos) => {
        reasignar.mutate(datos)
      })}
    >
      <SelectField
        label="A quién se la pasás"
        placeholder={
          personas.isPending ? 'Cargando las personas…' : 'Al equipo, sin persona puntual'
        }
        options={(personas.data ?? []).map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
        error={errors.persona_uuid?.message}
        {...form.register('persona_uuid')}
      />
      <FormMessage message={personas.error?.message} />
    </FormDialog>
  )
}
