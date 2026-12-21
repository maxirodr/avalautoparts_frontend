import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { Destinatarios, Horarios } from './horariosApi'
import { useGuardarDestinatarios } from './useHorarios'

interface DestinatariosDialogProps {
  horarios: Horarios
  actuales: Destinatarios
  onClose: () => void
  onDone: (message: string) => void
}

const comoOpcion = ({ uuid, nombre }: { uuid: string; nombre: string }) => ({
  value: uuid,
  label: nombre,
})

/** A quién le llega el intento de entrar fuera de horario: personas, roles enteros o los dos. */
export function DestinatariosDialog(props: DestinatariosDialogProps) {
  const { horarios, actuales, onClose, onDone } = props
  const [roles, setRoles] = useState(actuales.roles.map(({ uuid }) => uuid))
  const [personas, setPersonas] = useState(actuales.personas.map(({ uuid }) => uuid))
  const [permisos, setPermisos] = useState(actuales.permisos.map(({ clave }) => clave))
  const [buscar, setBuscar] = useState('')
  const guardar = useGuardarDestinatarios()

  // Quien ya no tiene acceso sigue a la vista mientras esté elegido, para poder sacarlo.
  const todas = [...actuales.personas.filter(({ activo }) => !activo), ...horarios.personas].map(
    comoOpcion,
  )
  const texto = buscar.trim().toLocaleLowerCase('es')
  const visibles = todas.filter(
    ({ value, label }) => personas.includes(value) || label.toLocaleLowerCase('es').includes(texto),
  )

  return (
    <Dialog
      title="A quién se le avisa"
      description="Reciben un aviso cuando alguien intenta entrar fuera de su horario. Sin nadie marcado, les llega a los administradores generales."
      onClose={onClose}
    >
      <CheckboxGroup
        legend="Todos los que tengan el rol"
        options={horarios.roles
          .filter(({ uuid, activo }) => activo || roles.includes(uuid))
          .map(comoOpcion)}
        value={roles}
        onChange={setRoles}
      />
      {actuales.permisos.length === 0 ? null : (
        <CheckboxGroup
          legend="Todos los que puedan"
          options={actuales.permisos.map(({ clave, descripcion }) => ({
            value: clave,
            label: descripcion,
          }))}
          value={permisos}
          onChange={setPermisos}
        />
      )}
      <TextField
        label="Buscar persona"
        type="search"
        value={buscar}
        onChange={(event) => {
          setBuscar(event.target.value)
        }}
      />
      <CheckboxGroup
        legend="Estas personas"
        options={visibles}
        value={personas}
        onChange={setPersonas}
      />
      <FormMessage message={guardar.error?.message} />
      <div className="dialog__actions">
        <Button
          className="button--primary"
          disabled={guardar.isPending}
          onClick={() => {
            guardar.mutate(
              { personas, roles, permisos },
              {
                onSuccess: ({ message }) => {
                  onDone(message ?? 'Se guardó a quién le llega el aviso.')
                },
              },
            )
          }}
        >
          {guardar.isPending ? 'Guardando…' : 'Guardar a quién se avisa'}
        </Button>
      </div>
    </Dialog>
  )
}
