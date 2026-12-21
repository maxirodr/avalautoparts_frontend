import { z } from 'zod'
import { Controller } from 'react-hook-form'
import { useZodForm } from '@/shared/forms/useZodForm'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { FormDialog } from '@/shared/ui/FormDialog'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import { FUNCIONES, TIPOS, type Ubicacion } from '../api/configuracionApi'
import { EnUso } from '@/shared/ui/EnUso'
import { useGuardar } from './useGuardar'

const schema = z.object({
  nombre: z.string().trim().min(1, 'Escribí el nombre de la ubicación.').max(60),
  tipo: z.string(),
  direccion: z.string().trim().max(255),
  funciones: z.array(z.string()),
  activo: z.boolean(),
})

interface UbicacionDialogProps {
  ubicacion: Ubicacion | null
  onClose: () => void
}

export function UbicacionDialog({ ubicacion, onClose }: UbicacionDialogProps) {
  const form = useZodForm(schema, {
    defaultValues: {
      nombre: ubicacion?.nombre ?? '',
      tipo: ubicacion?.tipo ?? 'propia',
      direccion: ubicacion?.direccion ?? '',
      funciones: ubicacion?.funciones ?? [],
      activo: ubicacion?.activo ?? true,
    },
  })
  const { errors } = form.formState
  const { guardar, isPending } = useGuardar(form.setError, ['nombre', 'tipo', 'direccion'], onClose)
  return (
    <FormDialog
      title={ubicacion === null ? 'Nueva ubicación' : `Editar ${ubicacion.nombre}`}
      error={errors.root?.server?.message}
      pending={isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit(({ direccion, ...datos }) => {
        guardar({
          method: ubicacion === null ? 'POST' : 'PUT',
          path:
            ubicacion === null
              ? '/predio/ubicaciones'
              : `/predio/ubicaciones/${encodeURIComponent(ubicacion.uuid)}`,
          body: { ...datos, direccion: direccion === '' ? null : direccion },
        })
      })}
    >
      <TextField label="Nombre" error={errors.nombre?.message} {...form.register('nombre')} />
      <SelectField label="Es" options={TIPOS} {...form.register('tipo')} />
      <TextField
        label="Dirección (opcional)"
        error={errors.direccion?.message}
        {...form.register('direccion')}
      />
      <Controller
        control={form.control}
        name="funciones"
        render={({ field }) => (
          <CheckboxGroup
            legend="Qué se hace ahí"
            options={FUNCIONES}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {ubicacion === null ? null : <EnUso {...form.register('activo')} />}
    </FormDialog>
  )
}
