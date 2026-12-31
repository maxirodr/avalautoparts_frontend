import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { SelectField } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import type { FiltrosDeEquivalencias as Filtros, OpcionesDeEquivalencias } from './equivalenciasApi'

interface FiltrosDeEquivalenciasProps {
  opciones: OpcionesDeEquivalencias
  onBuscar: (filtros: Filtros) => void
}

/** Buscar un código por cómo empieza, por la pieza o por un modelo al que le sirve. */
export function FiltrosDeEquivalencias({ opciones, onBuscar }: FiltrosDeEquivalenciasProps) {
  const [valores, setValores] = useState<Filtros>({
    buscar: '',
    pieza_catalogo_id: '',
    modelo_id: '',
  })
  const campo = (nombre: keyof Filtros) => ({
    value: valores[nombre],
    onChange: (event: { target: { value: string } }) => {
      setValores((actuales) => ({ ...actuales, [nombre]: event.target.value }))
    },
  })
  const enviar = (event: SyntheticEvent) => {
    event.preventDefault()
    onBuscar({ ...valores, buscar: valores.buscar.trim() })
  }
  return (
    <form role="search" aria-label="Buscar códigos de equivalencia" onSubmit={enviar}>
      <div className="screen__filters">
        <TextField label="Código" maxLength={20} autoComplete="off" {...campo('buscar')} />
        <SelectField
          label="Pieza"
          placeholder="Todas"
          options={opciones.piezas.map(({ id, nombre }) => ({ value: String(id), label: nombre }))}
          {...campo('pieza_catalogo_id')}
        />
        <SelectField
          label="Modelo"
          placeholder="Todos"
          options={opciones.modelos.map(({ marca, modelo_id, modelo }) => ({
            value: String(modelo_id),
            label: modelo,
            group: marca,
          }))}
          {...campo('modelo_id')}
        />
        <Button type="submit">Buscar</Button>
      </div>
    </form>
  )
}
