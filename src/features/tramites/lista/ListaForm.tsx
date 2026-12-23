import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { guardarPiezas, type PiezaPosible, type Tramite } from '../api/tramitesApi'
import { useCambiarTramite } from '../hooks/useTramites'
import { rutaDelTramite } from '../rutasDeTramites'

interface ListaFormProps {
  tramite: Tramite
  posibles: readonly PiezaPosible[]
}

const comoOpcion = ({ pieza_uuid, codigo, descripcion }: PiezaPosible) => ({
  value: pieza_uuid,
  label: [codigo, descripcion].filter(Boolean).join(' · '),
})

/** Sin el número grabado la pieza se anula: el servidor lo toma de la ficha o no deja presentar. */
export function ListaForm({ tramite, posibles }: ListaFormProps) {
  const navigate = useNavigate()
  const gestiona = useCan('tramites.gestionar')
  const [elegidas, setElegidas] = useState<string[]>(
    tramite.lista.piezas.map(({ pieza_uuid }) => pieza_uuid),
  )
  const [numeros, setNumeros] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      tramite.lista.piezas.map(({ pieza_uuid, numero_grabado }) => [
        pieza_uuid,
        numero_grabado ?? '',
      ]),
    ),
  )
  const guardar = useCambiarTramite(() =>
    guardarPiezas(
      tramite.uuid,
      elegidas.map((pieza_uuid) => ({
        pieza_uuid,
        numero_grabado: numeros[pieza_uuid]?.trim() ?? null,
      })),
    ),
  )
  const cambiar = (nuevas: string[]) => {
    guardar.reset()
    setElegidas(nuevas)
  }
  const conAsterisco = posibles.filter(({ requiere_ingeniero }) => requiere_ingeniero)
  const lasDemas = posibles.filter(({ requiere_ingeniero }) => !requiere_ingeniero)
  const conNumero = posibles.filter(
    ({ pieza_uuid, exige_numero_grabado }) => exige_numero_grabado && elegidas.includes(pieza_uuid),
  )

  return (
    <>
      <CheckboxGroup
        legend="Con asterisco: llevan el informe del ingeniero"
        options={conAsterisco.map(comoOpcion)}
        value={elegidas}
        onChange={cambiar}
        disabled={!gestiona}
      />
      <CheckboxGroup
        legend="Las demás"
        options={lasDemas.map(comoOpcion)}
        value={elegidas}
        onChange={cambiar}
        disabled={!gestiona}
      />
      {conNumero.map(({ pieza_uuid, descripcion }) => (
        <TextField
          key={pieza_uuid}
          label={`Número grabado · ${descripcion}`}
          hint="Si está en la ficha del vehículo se completa solo."
          autoComplete="off"
          maxLength={40}
          value={numeros[pieza_uuid] ?? ''}
          readOnly={!gestiona}
          onChange={(event) => {
            setNumeros({ ...numeros, [pieza_uuid]: event.target.value })
          }}
        />
      ))}
      <FormMessage message={guardar.error?.message} />
      {gestiona ? (
        <div className="tramite-acciones">
          <Button
            className="button--primary"
            disabled={guardar.isPending}
            onClick={() => {
              guardar.mutate(undefined, {
                onSuccess: () => void navigate(rutaDelTramite(tramite.uuid)),
              })
            }}
          >
            {guardar.isPending ? 'Guardando…' : `Guardar la lista (${elegidas.length})`}
          </Button>
        </div>
      ) : null}
    </>
  )
}
