import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { Vehiculo } from '../api/predioApi'
import { nombreDelVehiculo } from '../recepcion/cargaDeRecepcion'
import { useBuscarVehiculo } from '../recepcion/useVehiculos'

/** El vehículo que se mueve: por el RP o la patente que lleva pintados. */
export function BuscarEnElPredio({ onElegir }: { onElegir: (vehiculo: Vehiculo) => void }) {
  const [texto, setTexto] = useState('')
  const buscar = useBuscarVehiculo()
  const encontrados = buscar.data?.vehiculos.filter(({ en_predio }) => en_predio) ?? []

  const enviar = (event: SyntheticEvent) => {
    event.preventDefault()
    const buscado = texto.trim()
    if (buscado === '') return
    buscar.mutate(buscado, {
      onSuccess: ({ vehiculos }) => {
        const [unico, ...otros] = vehiculos.filter(({ en_predio }) => en_predio)
        if (unico !== undefined && otros.length === 0) onElegir(unico)
      },
    })
  }

  return (
    <form className="recepcion__bloque" onSubmit={enviar} role="search">
      <TextField
        label="RP o patente del vehículo"
        className="recepcion__patente"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        value={texto}
        onChange={(event) => {
          setTexto(event.target.value.toUpperCase())
        }}
      />
      <Button
        type="submit"
        className="button--primary button--large button--block"
        disabled={buscar.isPending}
      >
        {buscar.isPending ? 'Buscando…' : 'Buscar'}
      </Button>
      <FormMessage message={buscar.error?.message ?? noEsta(buscar.data, encontrados.length)} />
      {encontrados.length > 1
        ? encontrados.map((vehiculo) => (
            <Button
              key={vehiculo.uuid}
              className="button--large button--block"
              onClick={() => {
                onElegir(vehiculo)
              }}
            >
              {nombreDelVehiculo(vehiculo)}
            </Button>
          ))
        : null}
    </form>
  )
}

function noEsta(
  resultado: { buscado: string; vehiculos: Vehiculo[]; sinSenal: boolean } | undefined,
  enElPredio: number,
): string | null {
  if (resultado === undefined || enElPredio > 0) return null
  if (resultado.sinSenal) return 'Para buscar un vehículo del predio hace falta señal.'
  return resultado.vehiculos.length === 0
    ? `No aparece ningún vehículo con «${resultado.buscado}».`
    : `${resultado.buscado} no está en el predio: primero hay que recibirlo.`
}
