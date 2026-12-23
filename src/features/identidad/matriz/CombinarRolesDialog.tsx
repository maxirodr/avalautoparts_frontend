import { useCallback } from 'react'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { RolDeMatriz } from './matrizApi'
import { areaElegida, areaFaltante, useAreaUnica, type AreaQueAdministra } from './areaDelRol'
import { AreaDelRolField } from './AreaDelRolField'
import { rolCombinadoSchema } from './rolSchemas'
import { useCrearRol } from './useMatriz'

interface CombinarRolesDialogProps {
  roles: readonly RolDeMatriz[]
  /** Las áreas de quien administra áreas; null si administra todo. */
  areas: readonly AreaQueAdministra[] | null
  onClose: () => void
  onDone: (message: string) => void
}

/** Dividir = un rol nuevo con los permisos de uno (después se destilda). Combinar = suma de varios. */
export function CombinarRolesDialog({ roles, areas, onClose, onDone }: CombinarRolesDialogProps) {
  const form = useZodForm(rolCombinadoSchema, {
    defaultValues: { nombre: '', area: areaElegida(areas), basado_en: [] },
  })
  const { setValue } = form
  const elegirArea = useCallback(
    (uuid: string) => {
      setValue('area', uuid)
    },
    [setValue],
  )
  useAreaUnica(areas, form.watch('area'), elegirArea)
  const { errors } = form.formState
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
          showServerError(error, form.setError, ['nombre', 'area', 'basado_en'])
        },
      },
    )
  })

  return (
    <Dialog
      title="Dividir o combinar roles"
      description="Para dividir, elegí un rol: el nuevo arranca con sus mismos permisos y después destildás lo que no le corresponde. Para combinar, elegí varios: el nuevo suma los permisos de todos."
      onClose={onClose}
    >
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Nombre del rol nuevo"
          error={errors.nombre?.message}
          {...form.register('nombre')}
        />
        <AreaDelRolField
          areas={areas}
          error={errors.area?.message}
          registro={form.register('area')}
        />
        <fieldset className="dialog__fieldset">
          <legend>Basado en</legend>
          {roles.map((rol) => (
            <label key={rol.uuid} className="checkbox-field">
              <input type="checkbox" value={rol.uuid} {...form.register('basado_en')} />
              {rol.nombre}
            </label>
          ))}
        </fieldset>
        <FormMessage message={errors.basado_en?.message} />
        <FormMessage message={errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={crear.isPending}>
            {crear.isPending ? 'Creando…' : 'Crear el rol'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
