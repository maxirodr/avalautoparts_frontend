import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { TextField } from '@/shared/ui/TextField'
import type { OpcionesDeSuscripcion, Suscripcion } from './suscripcionesApi'
import { useGuardarSuscripcion, useOpcionesDeSuscripcion } from './useSuscripcion'

interface ElegirQuienRecibeDialogProps {
  tipo: string
  descripcion: string
  actuales: Suscripcion
  onClose: () => void
  onDone: (message: string) => void
}

const SIN_NADIE = 'Sin nadie marcado, les llega a los administradores generales.'

/** La ventana de elegir: pide a quién se puede elegir recién cuando se abre. */
export function ElegirQuienRecibeDialog(props: ElegirQuienRecibeDialogProps) {
  const { tipo, descripcion, onClose } = props
  const opciones = useOpcionesDeSuscripcion(tipo)
  return (
    <Dialog
      title="A quién se le avisa"
      description={`${descripcion} ${SIN_NADIE}`}
      onClose={onClose}
    >
      {opciones.isPending ? <LoadingState label="Cargando a quién podés elegir…" /> : null}
      {opciones.isError ? (
        <QueryProblem error={opciones.error} onRetry={() => void opciones.refetch()} />
      ) : null}
      {opciones.data === undefined ? null : <Eleccion {...props} opciones={opciones.data} />}
    </Dialog>
  )
}

const comoOpcion = ({ uuid, nombre }: { uuid: string; nombre: string }) => ({
  value: uuid,
  label: nombre,
})

function Eleccion({
  tipo,
  actuales,
  opciones,
  onDone,
}: ElegirQuienRecibeDialogProps & { opciones: OpcionesDeSuscripcion }) {
  const [roles, setRoles] = useState(actuales.roles.map(({ uuid }) => uuid))
  const [personas, setPersonas] = useState(actuales.personas.map(({ uuid }) => uuid))
  const [permisos, setPermisos] = useState(actuales.permisos.map(({ clave }) => clave))
  const [buscar, setBuscar] = useState('')
  const guardar = useGuardarSuscripcion(tipo)

  // Quien ya no tiene acceso sigue a la vista mientras esté elegido, para poder sacarlo.
  const elegibles = opciones.personas.filter(({ activo }) => activo)
  const yaSinAcceso = actuales.personas.filter(
    ({ uuid, activo }) => !activo && !elegibles.some((una) => una.uuid === uuid),
  )
  const texto = buscar.trim().toLocaleLowerCase('es')
  const visibles = [...yaSinAcceso, ...elegibles]
    .map(comoOpcion)
    .filter(
      ({ value, label }) =>
        personas.includes(value) || label.toLocaleLowerCase('es').includes(texto),
    )

  return (
    <>
      <CheckboxGroup
        legend="Todos los que tengan el rol"
        options={opciones.roles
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
    </>
  )
}
