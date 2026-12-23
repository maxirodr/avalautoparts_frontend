import { useState, type SyntheticEvent } from 'react'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import type { Vehiculo } from '../api/predioApi'
import { nombreDelVehiculo } from '../recepcion/cargaDeRecepcion'
import { useBuscarVehiculo } from '../recepcion/useVehiculos'
import { VehiculoYaRecibido } from './VehiculoYaRecibido'

interface BuscarVehiculoProps {
  onElegir: (vehiculo: Vehiculo) => void
  onRegistrarIgual: (buscado: string) => void
  /** Quien solo mira el predio busca el vehículo y ve qué trae, sin recibirlo. */
  soloMirar?: boolean
}

/** Qué vehículo llegó. Si no aparece, se registra igual: ninguno entra sin quedar registrado. */
export function BuscarVehiculo({
  onElegir,
  onRegistrarIgual,
  soloMirar = false,
}: BuscarVehiculoProps) {
  const [texto, setTexto] = useState('')
  const [yaRecibido, setYaRecibido] = useState<Vehiculo | null>(null)
  const buscar = useBuscarVehiculo()
  const encontrados = buscar.data?.vehiculos ?? []
  const nadie = encontrados.length === 0

  const elegir = (vehiculo: Vehiculo) => {
    if (vehiculo.en_predio) setYaRecibido(vehiculo)
    else onElegir(vehiculo)
  }
  const enviar = (event: SyntheticEvent) => {
    event.preventDefault()
    const buscado = texto.trim()
    if (buscado === '') return
    setYaRecibido(null)
    buscar.mutate(buscado, {
      onSuccess: ({ vehiculos: [unico, ...otros] }) => {
        if (unico !== undefined && otros.length === 0) elegir(unico)
      },
    })
  }

  return (
    <>
      {soloMirar ? (
        <FormMessage
          tone="info"
          message="Solo para mirar: ves qué trae cada vehículo, pero recibirlo lo hace quien tiene ese permiso."
        />
      ) : null}
      <form className="recepcion__bloque" onSubmit={enviar} role="search">
        <TextField
          label={soloMirar ? 'Patente, chasis o RP del vehículo' : 'Patente del vehículo que llega'}
          hint={
            soloMirar
              ? undefined
              : 'También sirve el número de chasis o el RP. Si no aparece, se registra igual y queda por identificar.'
          }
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
      </form>
      <FormMessage message={buscar.error?.message} />
      {buscar.data?.sinSenal === true ? (
        <FormMessage
          tone="info"
          message="Sin señal: se buscó entre los vehículos por llegar que están guardados en este celular."
        />
      ) : null}
      {yaRecibido === null ? null : (
        <VehiculoYaRecibido vehiculo={yaRecibido} conFotos={!soloMirar} />
      )}
      {encontrados.length > 1 && yaRecibido === null ? (
        <section className="recepcion__bloque">
          <h2>¿Cuál es?</h2>
          {encontrados.map((vehiculo) => (
            <Button
              key={vehiculo.uuid}
              className="button--large button--block"
              onClick={() => {
                elegir(vehiculo)
              }}
            >
              {nombreDelVehiculo(vehiculo)}
            </Button>
          ))}
        </section>
      ) : null}
      {buscar.data === undefined || (soloMirar && !nadie) ? null : soloMirar ? (
        <p role="status">{`No aparece ningún vehículo con «${buscar.data.buscado}».`}</p>
      ) : (
        <section className="recepcion__bloque">
          {nadie ? (
            <p role="status">{`No aparece ningún vehículo con «${buscar.data.buscado}».`}</p>
          ) : null}
          <Button
            className={`${nadie ? 'button--primary ' : ''}button--large button--block`}
            onClick={() => {
              onRegistrarIgual(nadie ? buscar.data.buscado : '')
            }}
          >
            {nadie ? 'Registrar por identificar' : 'No es este: registrar por identificar'}
          </Button>
        </section>
      )}
    </>
  )
}
