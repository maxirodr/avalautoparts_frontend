import { FormProvider } from 'react-hook-form'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { showServerError } from '@/shared/forms/showServerError'
import { DatosDePersonaFields } from './DatosDePersonaFields'
import { datosDePersonaSchema } from './personaSchemas'
import {
  editarPersona,
  type CambiosDePersona,
  type FichaDePersona,
  type OpcionesDePersonas,
} from './personasApi'
import { useCambiarPersona } from './usePersonas'

interface EditarDatosFormProps {
  persona: FichaDePersona
  opciones: OpcionesDePersonas
  onDone: (message: string) => void
}

export function EditarDatosForm({ persona, opciones, onDone }: EditarDatosFormProps) {
  const sucursalesActuales = persona.sucursales.map(({ uuid }) => uuid)
  const form = useZodForm(datosDePersonaSchema, {
    defaultValues: {
      nombre: persona.nombre,
      usuario: persona.usuario,
      email: persona.email ?? '',
      area: persona.area?.uuid ?? '',
      sucursales: sucursalesActuales,
    },
  })
  const editar = useCambiarPersona((cambios: CambiosDePersona) =>
    editarPersona(persona.uuid, cambios),
  )
  const { isDirty, dirtyFields, errors } = form.formState
  const onSubmit = form.handleSubmit((values) => {
    // Solo lo que cambió: un administrador de área no puede mandar un área que no toca.
    const cambios = {
      ...(dirtyFields.nombre === true ? { nombre: values.nombre } : {}),
      ...(dirtyFields.usuario === true ? { usuario: values.usuario } : {}),
      ...(dirtyFields.email === true ? { email: values.email } : {}),
      ...(dirtyFields.area === true ? { area: values.area === '' ? null : values.area } : {}),
      ...(values.sucursales.join() === sucursalesActuales.join()
        ? {}
        : { sucursales: values.sucursales }),
    }
    editar.mutate(cambios, {
      onSuccess: ({ message }) => {
        form.reset(values)
        onDone(message ?? 'Se guardaron los cambios.')
      },
      onError: (error) => {
        const campos = ['nombre', 'usuario', 'email', 'area', 'sucursales'] as const
        showServerError(error, form.setError, campos)
      },
    })
  })

  return (
    <FormProvider {...form}>
      <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
        <DatosDePersonaFields opciones={opciones} areaActual={persona.area?.uuid} />
        <FormMessage message={errors.root?.server?.message} />
        <Button type="submit" className="button--primary" disabled={!isDirty || editar.isPending}>
          {editar.isPending ? 'Guardando…' : 'Guardar los datos'}
        </Button>
      </form>
    </FormProvider>
  )
}
