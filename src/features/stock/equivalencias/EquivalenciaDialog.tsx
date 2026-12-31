import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { showServerError } from '@/shared/forms/showServerError'
import { useZodForm } from '@/shared/forms/useZodForm'
import { nuevoUuid } from '@/shared/offline/uuid'
import { FormDialog } from '@/shared/ui/FormDialog'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import {
  camposDe,
  esquemaDeEquivalencia,
  paraElServidor,
  valoresDe,
  type FormDeEquivalencia,
} from './equivalenciaForm'
import {
  crearEquivalencia,
  editarEquivalencia,
  type Equivalencia,
  type OpcionesDeEquivalencias,
} from './equivalenciasApi'
import { ModelosDeLaEquivalencia } from './ModelosDeLaEquivalencia'

interface EquivalenciaDialogProps {
  /** Null: es un código nuevo. */
  equivalencia: Equivalencia | null
  opciones: OpcionesDeEquivalencias
  onGuardada: (mensaje: string | null) => void
  onClose: () => void
}

/** Alta y edición de un código de equivalencia: la pieza y los modelos y años a los que les sirve. */
export function EquivalenciaDialog(props: EquivalenciaDialogProps) {
  const { equivalencia, opciones, onGuardada, onClose } = props
  const [uuid] = useState(() => nuevoUuid())
  const form = useZodForm(esquemaDeEquivalencia, { defaultValues: valoresDe(equivalencia) })
  const { errors } = form.formState
  const guardar = useMutation({
    mutationFn: (datos: FormDeEquivalencia) =>
      equivalencia === null
        ? crearEquivalencia(uuid, paraElServidor(datos))
        : editarEquivalencia(equivalencia.uuid, paraElServidor(datos)),
    onSuccess: ({ message }) => {
      onGuardada(message)
    },
    onError: (error, datos) => {
      showServerError(error, form.setError, camposDe(datos.modelos.length))
    },
  })
  return (
    <FormDialog
      title={
        equivalencia === null
          ? 'Nuevo código de equivalencia'
          : `Editar el código ${equivalencia.codigo}`
      }
      description="La misma pieza les sirve a todos los modelos y años de la lista."
      error={errors.root?.server?.message}
      pending={guardar.isPending}
      onClose={onClose}
      onSubmit={form.handleSubmit((datos) => {
        guardar.mutate(datos)
      })}
    >
      <TextField
        label="Código"
        maxLength={20}
        autoComplete="off"
        error={errors.codigo?.message}
        {...form.register('codigo')}
      />
      <SelectField
        label="Pieza"
        placeholder="Elegí la pieza del catálogo"
        options={opciones.piezas.map(({ id, nombre }) => ({ value: String(id), label: nombre }))}
        error={errors.pieza_catalogo_id?.message}
        {...form.register('pieza_catalogo_id')}
      />
      <TextField
        label="Descripción (opcional)"
        maxLength={255}
        error={errors.descripcion?.message}
        {...form.register('descripcion')}
      />
      <ModelosDeLaEquivalencia
        form={form}
        modelos={opciones.modelos.map(({ marca, modelo_id, modelo }) => ({
          value: String(modelo_id),
          label: modelo,
          group: marca,
        }))}
      />
    </FormDialog>
  )
}
