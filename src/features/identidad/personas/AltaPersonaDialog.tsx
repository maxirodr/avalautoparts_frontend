import { FormProvider, useController } from 'react-hook-form'
import { useZodForm } from '@/shared/forms/useZodForm'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { showServerError } from '@/shared/forms/showServerError'
import { DatosDePersonaFields } from './DatosDePersonaFields'
import { personaNuevaSchema } from './personaSchemas'
import type { OpcionesDePersonas } from './personasApi'
import { useCrearPersona } from './usePersonas'

interface AltaPersonaDialogProps {
  opciones: OpcionesDePersonas
  onClose: () => void
  onDone: (message: string) => void
}

/** Quien administra una sola área da de alta en esa área: ya viene elegida. */
function areaInicial({ areas }: OpcionesDePersonas): string {
  const asignables = areas.filter(({ asignable }) => asignable)
  const [unica] = asignables
  return asignables.length === 1 && unica !== undefined ? unica.uuid : ''
}

export function AltaPersonaDialog({ opciones, onClose, onDone }: AltaPersonaDialogProps) {
  const form = useZodForm(personaNuevaSchema, {
    defaultValues: {
      nombre: '',
      usuario: '',
      email: '',
      area: areaInicial(opciones),
      sucursales: [],
      roles: [],
    },
  })
  const roles = useController({ control: form.control, name: 'roles' })
  const crear = useCrearPersona()
  const onSubmit = form.handleSubmit((values) => {
    crear.mutate(
      { ...values, area: values.area === '' ? null : values.area },
      {
        onSuccess: ({ message }) => {
          onDone(message ?? `Se dio de alta a ${values.nombre}.`)
        },
        onError: (error) => {
          const campos = ['nombre', 'usuario', 'email', 'area', 'roles', 'sucursales'] as const
          showServerError(error, form.setError, campos)
        },
      },
    )
  })

  return (
    <Dialog
      title="Dar de alta una persona"
      description="Le llega un correo con un enlace para elegir su contraseña."
      onClose={onClose}
    >
      <FormProvider {...form}>
        <form className="dialog__form" noValidate onSubmit={(event) => void onSubmit(event)}>
          <DatosDePersonaFields opciones={opciones} />
          <CheckboxGroup
            legend="Roles"
            hint="Puede tener más de uno: ve la suma de lo que cada uno le habilita."
            options={opciones.roles
              .filter(({ activo, asignable }) => activo && asignable)
              .map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
            value={roles.field.value}
            onChange={(value) => {
              roles.field.onChange(value)
            }}
            error={form.formState.errors.roles?.message}
          />
          <FormMessage message={form.formState.errors.root?.server?.message} />
          <div className="dialog__actions">
            <Button type="submit" className="button--primary" disabled={crear.isPending}>
              {crear.isPending ? 'Guardando…' : 'Dar de alta'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Dialog>
  )
}
