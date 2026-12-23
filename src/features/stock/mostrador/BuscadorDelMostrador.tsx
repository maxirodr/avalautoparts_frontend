import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { FiltrosDelMostrador, OpcionesDelMostrador } from '../api/stockApi'
import { leerBusqueda, type BusquedaLeida } from './leerBusqueda'

const MAXIMO_A_ELEGIR = 12

interface BuscadorDelMostradorProps {
  opciones: OpcionesDelMostrador
  onBuscar: (filtros: FiltrosDelMostrador) => void
}

/** «¿Lo tenés?»: se escribe de corrido y Enter. Si hay más de una pieza posible, se elige. */
export function BuscadorDelMostrador({ opciones, onBuscar }: BuscadorDelMostradorProps) {
  const [texto, setTexto] = useState('')
  const [leida, setLeida] = useState<BusquedaLeida | null>(null)

  const enviar = (event: SyntheticEvent) => {
    event.preventDefault()
    if (texto.trim() === '') return
    const nueva = leerBusqueda(texto, opciones)
    setLeida(nueva)
    const seEntiende = nueva.sinReconocer === '' && nueva.piezasPosibles.length === 0
    if (seEntiende) onBuscar(nueva.filtros)
  }

  return (
    <>
      <form className="buscador" role="search" onSubmit={enviar}>
        <TextField
          label="¿Qué buscan?"
          hint="La pieza con el modelo y el año, el RP o la oblea."
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          value={texto}
          onChange={(event) => {
            setTexto(event.target.value)
          }}
        />
        <Button type="submit" className="button--primary button--large">
          Buscar
        </Button>
      </form>
      {leida === null || leida.sinReconocer === '' ? null : (
        <FormMessage
          tone="info"
          message={`En el stock no hay ninguna pieza que se llame «${leida.sinReconocer}». Probá con otra palabra o buscá por cada dato.`}
        />
      )}
      {leida === null || leida.piezasPosibles.length === 0 ? null : (
        <div role="group" aria-label="¿Cuál pieza?" className="posibles">
          <p>¿Cuál pieza?</p>
          {leida.piezasPosibles.slice(0, MAXIMO_A_ELEGIR).map(({ id, nombre }) => (
            <Button
              key={id}
              onClick={() => {
                setLeida(null)
                onBuscar({ ...leida.filtros, pieza_catalogo_id: String(id) })
              }}
            >
              {nombre}
            </Button>
          ))}
          {leida.piezasPosibles.length > MAXIMO_A_ELEGIR ? (
            <p>Hay más: escribí alguna palabra más de la pieza.</p>
          ) : null}
        </div>
      )}
    </>
  )
}
