import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { PiezaDeDeposito } from '../deposito/depositoApi'
import { GrupoDePiezas } from './GrupoDePiezas'
import {
  cambiarGrupo,
  CLAVE_PARTIDO,
  claveDelVehiculo,
  fetchPiezasDelVehiculo,
  type Estructura,
  type TipoDeParte,
} from './partidoApi'
import { PartesDelVehiculo } from './PartesDelVehiculo'
import { PartirDialog } from './PartirDialog'
import { PERMISO_DE_PARTIR } from './textos'
import { UbicarParteDialog } from './UbicarParteDialog'
import './partido.css'

/** Las piezas de un vehículo en sus tres grupos (§6.4): sueltas, chasis y cabina. Desde acá el depósito lo parte. */
export function VehiculoPartidoPage() {
  const { caso = '' } = useParams()
  const queryClient = useQueryClient()
  const trabaja = useCan(PERMISO_DE_PARTIR)
  const [aviso, setAviso] = useState<string | null>(null)
  const [partiendo, setPartiendo] = useState(false)
  const [aUbicar, setAUbicar] = useState<Estructura | null>(null)
  const vehiculo = useQuery({
    queryKey: claveDelVehiculo(caso),
    queryFn: async () => (await fetchPiezasDelVehiculo(caso)).data,
  })
  const refrescar = () => queryClient.invalidateQueries({ queryKey: CLAVE_PARTIDO })
  const pasar = useMutation({
    mutationFn: ({ pieza, a }: { pieza: PiezaDeDeposito; a: TipoDeParte }) =>
      cambiarGrupo(pieza.uuid, a),
    onSuccess: ({ message }) => {
      setAviso(message)
    },
    onSettled: refrescar,
  })
  if (vehiculo.isPending) return <LoadingState label="Cargando el vehículo…" />
  if (vehiculo.isError) {
    return <QueryProblem error={vehiculo.error} onRetry={() => void vehiculo.refetch()} />
  }
  const { data } = vehiculo
  const { rp, marca, modelo, anio, dominio, ubicacion } = data.vehiculo
  const nombre = [marca, modelo, anio, dominio].filter((dato) => dato !== null).join(' ')
  const cambia = trabaja && data.partido && data.lleva_cabina
  const onPasar = cambia
    ? (pieza: PiezaDeDeposito, a: TipoDeParte) => {
        setAviso(null)
        pasar.mutate({ pieza, a })
      }
    : undefined
  const pasando = pasar.isPending ? pasar.variables.pieza.uuid : null
  return (
    <Screen
      title={rp === null ? 'Vehículo sin RP' : `RP ${String(rp)}`}
      lead={nombre === '' ? 'Piezas del vehículo' : `${nombre} · piezas del vehículo`}
      actions={
        trabaja && !data.partido ? (
          <Button
            className="button--primary"
            onClick={() => {
              setAviso(null)
              setPartiendo(true)
            }}
          >
            Partir el vehículo
          </Button>
        ) : undefined
      }
    >
      <FormMessage tone="success" message={aviso} />
      <FormMessage message={pasar.error?.message} />
      {data.partido ? (
        <PartesDelVehiculo
          partes={data.estructuras}
          onUbicar={
            trabaja
              ? (parte) => {
                  setAviso(null)
                  setAUbicar(parte)
                }
              : undefined
          }
        />
      ) : (
        <p className="partido__entero">
          Vehículo entero · {ubicacion ?? 'sin ubicación en el predio'}
        </p>
      )}
      <GrupoDePiezas
        titulo="Sueltas"
        nota={
          data.partido
            ? 'Las que ya se sacaron del vehículo.'
            : 'El vehículo está entero: sus piezas no están en ninguna parte todavía.'
        }
        piezas={data.grupos.sueltas}
        pasando={pasando}
      />
      <GrupoDePiezas
        titulo="Chasis"
        nota="Las que siguen puestas en el chasis: se mueven con él."
        piezas={data.grupos.chasis}
        parte="chasis"
        onPasar={onPasar}
        pasando={pasando}
      />
      {data.grupos.cabina === null ? null : (
        <GrupoDePiezas
          titulo="Cabina"
          nota="Las que siguen puestas en la cabina: se mueven con ella."
          piezas={data.grupos.cabina}
          parte="cabina"
          onPasar={onPasar}
          pasando={pasando}
        />
      )}
      {partiendo ? (
        <PartirDialog
          caso={caso}
          vehiculo={data}
          onPartido={(partido, mensaje) => {
            queryClient.setQueryData(claveDelVehiculo(caso), partido)
            setAviso(mensaje)
            setPartiendo(false)
            void refrescar()
          }}
          onClose={() => {
            setPartiendo(false)
          }}
        />
      ) : null}
      {aUbicar === null ? null : (
        <UbicarParteDialog
          parte={aUbicar}
          onUbicada={(mensaje) => {
            setAviso(mensaje)
            setAUbicar(null)
            void refrescar()
          }}
          onClose={() => {
            setAUbicar(null)
          }}
        />
      )}
    </Screen>
  )
}
