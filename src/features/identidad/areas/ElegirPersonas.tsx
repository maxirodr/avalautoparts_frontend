import { useState } from 'react'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { useDebounced } from '@/shared/ui/useDebounced'
import { CON_ACCESO } from '../personas/FiltroDePersonas'
import { usePersonas } from '../personas/usePersonas'

interface Persona {
  uuid: string
  nombre: string
}

interface ElegirPersonasProps {
  legend: string
  /** Las que ya estaban: siguen a la vista aunque la búsqueda no las traiga. */
  yaElegidas: readonly Persona[]
  value: readonly string[]
  onChange: (uuids: string[]) => void
}

/** Elegir personas con acceso, buscándolas en el servidor. */
export function ElegirPersonas({ legend, yaElegidas, value, onChange }: ElegirPersonasProps) {
  const [texto, setTexto] = useState('')
  const [marcadas, setMarcadas] = useState<readonly Persona[]>(yaElegidas)
  const buscar = useDebounced(texto.trim())
  const personas = usePersonas({ estado: CON_ACCESO, buscar, per_page: 100 })
  const encontradas = personas.data?.items ?? []
  const fuera = marcadas.filter(
    ({ uuid }) => value.includes(uuid) && !encontradas.some((persona) => persona.uuid === uuid),
  )

  return (
    <>
      <TextField
        label="Buscar persona"
        type="search"
        value={texto}
        onChange={(event) => {
          setTexto(event.target.value)
        }}
      />
      <FormMessage message={personas.error?.message} />
      <CheckboxGroup
        legend={legend}
        options={[...fuera, ...encontradas].map(({ uuid, nombre }) => ({
          value: uuid,
          label: nombre,
        }))}
        value={value}
        onChange={(uuids, tocada) => {
          const persona = encontradas.find(({ uuid }) => uuid === tocada)
          if (persona !== undefined && uuids.includes(tocada)) setMarcadas([...marcadas, persona])
          onChange(uuids)
        }}
      />
    </>
  )
}
