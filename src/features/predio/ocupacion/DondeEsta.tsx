import { useMutation } from '@tanstack/react-query'
import { useState, type SyntheticEvent } from 'react'
import { CompactarDesdeElPatio } from '@/features/stock/compactacion/CompactarDesdeElPatio'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { buscarVehiculos } from '../api/predioApi'
import { queVehiculoEs, rpDe } from './nombreCorto'

/** «¿Dónde está el RP 4005?», sin salir a caminar el predio. */
export function DondeEsta() {
  const [texto, setTexto] = useState('')
  const buscar = useMutation({
    mutationFn: async (buscado: string) => ({
      buscado,
      vehiculos: (await buscarVehiculos(buscado)).data,
    }),
  })
  const enviar = (event: SyntheticEvent) => {
    event.preventDefault()
    if (texto.trim() !== '') buscar.mutate(texto.trim())
  }
  return (
    <section className="ocupacion__buscar">
      <form role="search" onSubmit={enviar}>
        <TextField
          label="¿Dónde está?"
          hint="RP, patente o número de chasis"
          autoComplete="off"
          value={texto}
          onChange={(event) => {
            setTexto(event.target.value)
          }}
        />
        <Button type="submit" disabled={buscar.isPending}>
          {buscar.isPending ? 'Buscando…' : 'Buscar'}
        </Button>
      </form>
      <FormMessage message={buscar.error?.message} />
      {buscar.data?.vehiculos.length === 0 ? (
        <FormMessage
          tone="info"
          message={`No aparece ningún vehículo con «${buscar.data.buscado}».`}
        />
      ) : null}
      <ul className="ocupacion__lista" aria-label="Resultado">
        {buscar.data?.vehiculos.map((vehiculo) => (
          <li key={vehiculo.uuid}>
            <strong>{rpDe(vehiculo)}</strong>
            <span>
              {`${queVehiculoEs(vehiculo)} · ${vehiculo.ubicacion ?? 'todavía no llegó al predio'}`}
            </span>
            {vehiculo.en_predio ? (
              <CompactarDesdeElPatio
                caso={vehiculo.uuid}
                nombre={rpDe(vehiculo)}
                dondeEsta={vehiculo.ubicacion}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
