import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import type { FiltrosDeActividad as Filtros } from './actividadApi'
import { useAcciones, usePersonasDelRegistro } from './useActividad'

interface FiltrosDeActividadProps {
  filtros: Filtros
  onChange: (cambio: Partial<Filtros>) => void
  /** El servidor rechazó las fechas. */
  errorDeFechas: string | undefined
}

export function FiltrosDeActividad(props: FiltrosDeActividadProps) {
  const { filtros, onChange, errorDeFechas } = props
  const acciones = useAcciones()
  const personas = usePersonasDelRegistro()

  return (
    <div className="screen__filters">
      <SelectField
        label="Persona"
        placeholder="Todas"
        options={(personas.data ?? []).map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
        error={personas.error?.message}
        value={filtros.persona}
        onChange={(event) => {
          onChange({ persona: event.target.value })
        }}
      />
      <SelectField
        label="Tipo"
        placeholder="Todos"
        options={(acciones.data ?? []).map(({ accion, etiqueta }) => ({
          value: accion,
          label: etiqueta,
        }))}
        value={filtros.accion}
        onChange={(event) => {
          onChange({ accion: event.target.value })
        }}
      />
      <SelectField
        label="Resultado"
        placeholder="Todos"
        options={[
          { value: 'ok', label: 'Hecho' },
          { value: 'denegado', label: 'Denegado' },
          { value: 'error', label: 'Con error' },
        ]}
        value={filtros.resultado}
        onChange={(event) => {
          onChange({ resultado: event.target.value })
        }}
      />
      <TextField
        label="Desde"
        type="date"
        value={filtros.desde}
        onChange={(event) => {
          onChange({ desde: event.target.value })
        }}
      />
      <TextField
        label="Hasta"
        type="date"
        value={filtros.hasta}
        error={errorDeFechas}
        onChange={(event) => {
          onChange({ hasta: event.target.value })
        }}
      />
    </div>
  )
}
