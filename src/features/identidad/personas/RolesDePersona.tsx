import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { FormMessage } from '@/shared/ui/FormMessage'
import { cambiarRoles, type FichaDePersona, type OpcionesDePersonas } from './personasApi'
import { useCambiarPersona } from './usePersonas'

interface RolesDePersonaProps {
  persona: FichaDePersona
  opciones: OpcionesDePersonas
  onDone: (message: string) => void
}

/** Los roles se cambian con un clic (§4): cada casillero se guarda al tocarlo. */
export function RolesDePersona({ persona, opciones, onDone }: RolesDePersonaProps) {
  const cambiar = useCambiarPersona((roles: string[]) => cambiarRoles(persona.uuid, roles))
  const actuales = persona.roles.map(({ uuid }) => uuid)
  const elegidos = cambiar.isPending ? cambiar.variables : actuales
  const visibles = opciones.roles.filter(({ uuid, activo }) => activo || actuales.includes(uuid))

  return (
    <>
      <CheckboxGroup
        legend="Roles"
        hint="Cada cambio se guarda al tocarlo y rige desde ese momento. Con más de un rol, ve la suma."
        disabled={!persona.editable || cambiar.isPending}
        options={visibles.map(({ uuid, nombre, activo, asignable }) => ({
          value: uuid,
          label: activo ? nombre : `${nombre} (desactivado)`,
          disabled: !asignable,
        }))}
        value={elegidos}
        onChange={(roles) => {
          cambiar.mutate(roles, {
            onSuccess: ({ message }) => {
              onDone(message ?? 'Se guardaron los roles.')
            },
          })
        }}
      />
      <FormMessage message={cambiar.error?.message} />
    </>
  )
}
