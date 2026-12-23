import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { SelectField, type SelectOption } from '@/shared/ui/SelectField'
import { TextField } from '@/shared/ui/TextField'
import type {
  CampoDeBusqueda,
  FiltrosDelMostrador as Filtros,
  Opcion,
  OpcionesDelMostrador,
} from '../api/stockApi'

interface FiltrosDelMostradorProps {
  filtros: Filtros
  opciones: OpcionesDelMostrador
  onBuscar: (filtros: Filtros) => void
}

const deLista = (lista: readonly Opcion[]): SelectOption[] =>
  lista.map(({ id, nombre }) => ({ value: String(id), label: nombre }))

/** Cada dato por separado, para cuando escribirlo de corrido no alcanza (§6.4). */
export function FiltrosDelMostrador({ filtros, opciones, onBuscar }: FiltrosDelMostradorProps) {
  const [valores, setValores] = useState(filtros)
  const cambiar = (cambios: Filtros) => {
    setValores((actuales) => ({ ...actuales, ...cambios }))
  }
  const texto = (campo: CampoDeBusqueda) => ({
    value: valores[campo] ?? '',
    onChange: (event: { target: { value: string } }) => {
      cambiar({ [campo]: event.target.value })
    },
  })
  const modelos = opciones.modelos.filter(
    ({ marca_id }) =>
      (valores.marca_id ?? '') === '' || String(marca_id) === (valores.marca_id ?? ''),
  )
  const enviar = (event: SyntheticEvent) => {
    event.preventDefault()
    onBuscar(valores)
  }

  return (
    <form onSubmit={enviar} aria-label="Buscar por cada dato">
      <div className="screen__filters">
        <SelectField
          label="Pieza"
          placeholder="Todas"
          options={deLista(opciones.piezas)}
          {...texto('pieza_catalogo_id')}
        />
        <TextField label="RP" inputMode="numeric" maxLength={6} {...texto('rp')} />
        <TextField label="Oblea" maxLength={40} autoComplete="off" {...texto('oblea')} />
        <TextField
          label="Código histórico"
          maxLength={20}
          autoComplete="off"
          {...texto('codigo_historico')}
        />
        <SelectField
          label="Marca"
          placeholder="Todas"
          options={deLista(opciones.marcas)}
          value={valores.marca_id ?? ''}
          onChange={(event) => {
            cambiar({ marca_id: event.target.value, modelo_id: '' })
          }}
        />
        <SelectField
          label="Modelo"
          placeholder="Todos"
          options={deLista(modelos)}
          {...texto('modelo_id')}
        />
        <TextField label="Año" inputMode="numeric" maxLength={4} {...texto('anio')} />
        <TextField label="Versión" maxLength={80} {...texto('version')} />
        <SelectField
          label="Combustible"
          placeholder="Todos"
          options={opciones.combustibles.map((nombre) => ({ value: nombre, label: nombre }))}
          {...texto('combustible')}
        />
        <SelectField
          label="Ubicación"
          placeholder="Todas"
          options={deLista(opciones.ubicaciones)}
          {...texto('ubicacion_id')}
        />
        <Button type="submit">Buscar con estos datos</Button>
      </div>
    </form>
  )
}
