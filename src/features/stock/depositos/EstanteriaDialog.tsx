import { useMutation, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { comoTexto, enteroOpcional } from '@/shared/forms/entero'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { EnUso } from '@/shared/ui/EnUso'
import { FormDialog } from '@/shared/ui/FormDialog'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import {
  crearEstanteria,
  editarEstanteria,
  TIPOS_DE_ESTANTERIA,
  type Deposito,
  type Estanteria,
} from './depositosApi'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Escribí el nombre.').max(40, 'Hasta 40 letras.'),
  tipo: z.string(),
  capacidad: enteroOpcional.refine((n) => n !== 0, 'Dejala en blanco si no tiene tope.'),
  activo: z.boolean(),
})

interface EstanteriaDialogProps {
  deposito: Deposito
  estanteria: Estanteria | null
  onClose: () => void
}

export function EstanteriaDialog({ deposito, estanteria, onClose }: EstanteriaDialogProps) {
  const queryClient = useQueryClient()
  const form = useZodForm(schema, {
    defaultValues: {
      nombre: estanteria?.nombre ?? '',
      tipo: estanteria?.tipo ?? 'estanteria',
      capacidad: comoTexto(estanteria?.capacidad ?? null),
      activo: estanteria?.activo ?? true,
    },
  })
  const { errors } = form.formState
  const guardar = useMutation({
    mutationFn: ({ tipo, activo, ...datos }: z.output<typeof schema>) =>
      estanteria === null
        ? crearEstanteria(deposito.uuid, { ...datos, tipo })
        : editarEstanteria(estanteria.uuid, { ...datos, activo }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['stock', 'depositos'] })
      onClose()
    },
    onError: (error) => {
      showServerError(error, form.setError, ['nombre', 'tipo', 'capacidad'])
    },
  })
  return (
    <FormDialog
      title={
        estanteria === null
          ? `Nueva estantería en ${deposito.nombre}`
          : `Editar ${estanteria.nombre}`
      }
      error={errors.root?.server?.message}
      pending={guardar.isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit((datos) => {
        guardar.mutate(datos)
      })}
    >
      <TextField label="Nombre" error={errors.nombre?.message} {...form.register('nombre')} />
      {estanteria === null ? (
        <SelectField label="Es" options={TIPOS_DE_ESTANTERIA} {...form.register('tipo')} />
      ) : null}
      <TextField
        label="Cuántas piezas entran (opcional)"
        inputMode="numeric"
        hint="En blanco, sin tope."
        error={errors.capacidad?.message}
        {...form.register('capacidad')}
      />
      {estanteria === null ? null : <EnUso {...form.register('activo')} />}
    </FormDialog>
  )
}
