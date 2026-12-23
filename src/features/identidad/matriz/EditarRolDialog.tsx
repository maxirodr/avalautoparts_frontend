import { useState } from 'react'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { CambiosDeRol, RolDeMatriz } from './matrizApi'
import { rolEditadoSchema, type RolEditadoValues } from './rolSchemas'
import { useBorrarRol, useEditarRol } from './useMatriz'

interface EditarRolDialogProps {
  rol: RolDeMatriz
  /** Quien administra áreas renombra y activa sus roles; marcarlos fijos y borrarlos, no (ADR-004 §5). */
  porArea: boolean
  onClose: () => void
  onDone: (message: string) => void
}

function soloLoQueCambio(rol: RolDeMatriz, values: RolEditadoValues): CambiosDeRol {
  return {
    ...(values.nombre === rol.nombre ? {} : { nombre: values.nombre }),
    ...(values.activo === rol.activo ? {} : { activo: values.activo }),
    ...(values.fijo === rol.fijo ? {} : { fijo: values.fijo }),
  }
}

function personas(cantidad: number): string {
  if (cantidad === 0) return 'Nadie tiene este rol todavía.'
  return cantidad === 1 ? '1 persona tiene este rol.' : `${cantidad} personas tienen este rol.`
}

/** Renombrar, activar o desactivar, marcar como fijo y borrar un rol. Los fijos no se renombran ni se borran. */
export function EditarRolDialog({ rol, porArea, onClose, onDone }: EditarRolDialogProps) {
  const form = useZodForm(rolEditadoSchema, {
    defaultValues: { nombre: rol.nombre, activo: rol.activo, fijo: rol.fijo },
  })
  const editar = useEditarRol(rol.uuid)
  const borrar = useBorrarRol(rol.uuid)
  const [confirmandoBorrado, setConfirmandoBorrado] = useState(false)

  const onSubmit = form.handleSubmit((values) => {
    const cambios = soloLoQueCambio(rol, values)
    if (Object.keys(cambios).length === 0) {
      onClose()
      return
    }
    editar.mutate(cambios, {
      onSuccess: ({ message }) => {
        onDone(message ?? 'Se guardaron los cambios del rol.')
      },
      onError: (error) => {
        showServerError(error, form.setError, ['nombre', 'activo', 'fijo'])
      },
    })
  })

  return (
    <Dialog title={`Rol ${rol.nombre}`} description={personas(rol.personas)} onClose={onClose}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <TextField
          label="Nombre del rol"
          readOnly={rol.fijo}
          hint={rol.fijo ? 'Es un rol fijo: no se puede renombrar ni borrar.' : undefined}
          error={form.formState.errors.nombre?.message}
          {...form.register('nombre')}
        />
        <label className="checkbox-field">
          <input type="checkbox" {...form.register('activo')} />
          Activo
        </label>
        {porArea ? null : (
          <label className="checkbox-field">
            <input type="checkbox" {...form.register('fijo')} />
            Fijo, para que nadie lo borre por error
          </label>
        )}
        <FormMessage message={form.formState.errors.root?.server?.message} />
        <div className="dialog__actions">
          <Button type="submit" className="button--primary" disabled={editar.isPending}>
            {editar.isPending ? 'Guardando…' : 'Guardar'}
          </Button>
        </div>
      </form>
      {rol.fijo || porArea ? null : (
        <div className="dialog__form">
          <FormMessage message={borrar.error?.message} />
          {confirmandoBorrado ? (
            <div className="dialog__actions">
              <span>¿Borrar el rol {rol.nombre}? No se puede deshacer.</span>
              <Button
                className="button--danger"
                disabled={borrar.isPending}
                onClick={() => {
                  borrar.mutate(undefined, {
                    onSuccess: () => {
                      onDone(`Se borró el rol ${rol.nombre}.`)
                    },
                  })
                }}
              >
                {borrar.isPending ? 'Borrando…' : 'Sí, borrarlo'}
              </Button>
            </div>
          ) : (
            <Button
              className="button--danger"
              onClick={() => {
                setConfirmandoBorrado(true)
              }}
            >
              Borrar el rol
            </Button>
          )}
        </div>
      )}
    </Dialog>
  )
}
