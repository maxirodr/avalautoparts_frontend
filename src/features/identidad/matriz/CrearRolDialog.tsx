import { useCallback } from 'react'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { areaElegida, areaFaltante, useAreaUnica, type AreaQueAdministra } from './areaDelRol'
import { AreaDelRolField } from './AreaDelRolField'
import { rolNuevoSchema } from './rolSchemas'
import { useCrearRol } from './useMatriz'

interface CrearRolDialogProps {
  /** Las áreas de quien administra áreas; null si administra todo. */
  areas: readonly AreaQueAdministra[] | null
  onClose: () => void
  onDone: (message: string) => void
}

export function CrearRolDialog({ areas, onClose, onDone }: CrearRolDialogProps) {
  const form = useZodForm(rolNuevoSchema, {
    defaultValues: { nombre: '', area: areaElegida(areas), solo_lectura: false, externo: false },
  })
  const { setValue } = form
  const elegirArea = useCallback(
    (uuid: string) => {
      setValue('area', uuid)
    },
    [setValue],
  )
  useAreaUnica(areas, form.watch('area'), elegirArea)
  const crear = useCrearRol()
  const onSubmit = form.handleSubmit(({ area, ...values }) => {
    const falta = areaFaltante(areas, area)
    if (falta !== null) {
      form.setError('area', { message: falta })
      return
    }
    crear.mutate(
      { ...values, ...(area === '' ? {} : { area }) },
      {
        onSuccess: ({ message }) => {
          onDone(message ?? `Se creó el rol ${values.nombre}.`)
        },
        onError: (error) => {
          showServerError(error, form.setError, ['nombre', 'area', 'solo_lectura', 'externo'])
        },
      },
    )
  })

  return (
    <Dialog
      title="Crear un rol nuevo"
      description="Arranca sin permisos: después tildás en la grilla qué ve y qué hace."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Nombre del rol"
          error={form.formState.errors.nombre?.message}
          {...form.register('nombre')}
        />
        <AreaDelRolField
          areas={areas}
          error={form.formState.errors.area?.message}
          registro={form.register('area')}
        />
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('solo_lectura')} />
          Solo lectura: ve todo lo que se le habilite y no modifica nada
        </label>
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('externo')} />
          Colaborador externo, con permisos recortados
        </label>
        <FormMessage message={form.formState.errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={crear.isPending}>
            {crear.isPending ? 'Creando…' : 'Crear el rol'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
