import { z } from 'zod'
import { comoTexto, enteroOpcional } from '@/shared/forms/entero'
import { useZodForm } from '@/shared/forms/useZodForm'
import { FormDialog } from '@/shared/ui/FormDialog'
import { TextField } from '@/shared/ui/TextField'
import type { Zona } from '../api/configuracionApi'
import { EnUso } from '@/shared/ui/EnUso'
import { useGuardar } from './useGuardar'

const comun = {
  letra: z.string().trim().min(1, 'Indicá la letra de la zona.').max(4, 'Hasta 4 letras.'),
  nombre: z.string().trim().max(40, 'Hasta 40 letras.'),
  activo: z.boolean(),
}
const schemaPara = (esNueva: boolean) =>
  z.object({
    ...comun,
    tope: enteroOpcional.refine(
      (n) => esNueva || n !== null,
      'Indicá el tope de vehículos de la zona.',
    ),
  })

interface ZonaDialogProps {
  ubicacion: string
  zona: Zona | null
  onClose: () => void
}

export function ZonaDialog({ ubicacion, zona, onClose }: ZonaDialogProps) {
  const form = useZodForm(schemaPara(zona === null), {
    defaultValues: {
      letra: zona?.letra ?? '',
      nombre: zona?.nombre ?? '',
      tope: comoTexto(zona?.tope ?? null),
      activo: zona?.activo ?? true,
    },
  })
  const { errors } = form.formState
  const { guardar, isPending } = useGuardar(form.setError, ['letra', 'nombre', 'tope'], onClose)
  return (
    <FormDialog
      title={zona === null ? 'Nueva zona' : `Editar la zona ${zona.letra}`}
      description="El tope es cuántos vehículos entran en toda la zona, sin contar la descarga."
      error={errors.root?.server?.message}
      pending={isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit(({ letra, nombre, tope, activo }) => {
        guardar({
          method: zona === null ? 'POST' : 'PUT',
          path:
            zona === null
              ? `/predio/ubicaciones/${encodeURIComponent(ubicacion)}/zonas`
              : `/predio/zonas/${encodeURIComponent(zona.uuid)}`,
          body: {
            letra: letra.toUpperCase(),
            nombre: nombre === '' ? null : nombre,
            activo,
            ...(tope === null ? {} : { tope }),
          },
        })
      })}
    >
      <TextField label="Letra" error={errors.letra?.message} {...form.register('letra')} />
      <TextField
        label="Nombre (opcional)"
        error={errors.nombre?.message}
        {...form.register('nombre')}
      />
      <TextField
        label="Tope de vehículos"
        inputMode="numeric"
        hint={
          zona === null
            ? 'En blanco se carga con un valor inicial, que después se edita.'
            : undefined
        }
        error={errors.tope?.message}
        {...form.register('tope')}
      />
      {zona === null ? null : <EnUso {...form.register('activo')} />}
    </FormDialog>
  )
}
