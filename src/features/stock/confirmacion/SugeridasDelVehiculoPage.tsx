import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_SUGERIDAS } from '../rutasDeStock'
import { cuantasPiezas, identidad } from './identidad'
import { PiezaARevisar } from './PiezaARevisar'
import {
  confirmarTanda,
  fetchSugeridas,
  type Revision,
  type Revisiones,
  type SugeridasDelVehiculo,
} from './sugeridasApi'
import './sugeridas.css'

/** Una tanda: las piezas sugeridas de un vehículo, que se confirman o se descartan mirándolo. */
export function SugeridasDelVehiculoPage() {
  const { caso = '' } = useParams()
  // Quien solo mira ve qué falta confirmar, sin los botones que lo confirman.
  const puedeConfirmar = useCan('stock.confirmar_pieza')
  const queryClient = useQueryClient()
  const [revisiones, setRevisiones] = useState<Revisiones>({})
  const sugeridas = useQuery({
    queryKey: ['stock', 'sugeridas', caso],
    queryFn: async () => (await fetchSugeridas(caso)).data,
  })
  const guardar = useMutation({
    mutationFn: () => confirmarTanda(caso, revisiones),
    onSuccess: async () => {
      setRevisiones({})
      await queryClient.invalidateQueries({ queryKey: ['stock'] })
    },
  })
  const revisar = (pieza: string, revision: Revision | null) => {
    guardar.reset()
    setRevisiones((antes) => {
      const resto = Object.fromEntries(Object.entries(antes).filter(([uuid]) => uuid !== pieza))
      return revision === null ? resto : { ...resto, [pieza]: revision }
    })
  }

  if (sugeridas.isPending) return <LoadingState />
  if (sugeridas.isError) {
    return <QueryProblem error={sugeridas.error} onRetry={() => void sugeridas.refetch()} />
  }
  const { vehiculo, piezas } = sugeridas.data
  const marcadas = Object.keys(revisiones).length
  return (
    <Screen
      title={puedeConfirmar ? 'Confirmar piezas' : 'Piezas sugeridas'}
      lead={`${identidad(vehiculo)} · ${vehiculo.ubicacion ?? 'Sin ubicación cargada'}`}
      actions={
        <Link className="button-link" to={RUTA_SUGERIDAS}>
          Ver los otros vehículos
        </Link>
      }
      foot={
        puedeConfirmar
          ? 'Lo que no marques sigue como sugerido. La pieza que no está sale de la consulta de stock y queda registrado quién lo dijo.'
          : 'Las confirma o las descarta quien mira el vehículo.'
      }
    >
      <Fotos fotos={vehiculo.fotos} />
      <FormMessage
        tone="success"
        message={
          guardar.isSuccess ? `Revisaste ${cuantasPiezas(guardar.data.data.revisadas)}.` : undefined
        }
      />
      {piezas.length === 0 ? (
        <EmptyState
          title="No quedan piezas por confirmar"
          description="Ya se revisaron todas las de este vehículo."
        />
      ) : !puedeConfirmar ? (
        <ul className="revisar" aria-label="Piezas a confirmar">
          {piezas.map(({ uuid, nombre }) => (
            <li key={uuid}>
              <strong>{nombre}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <ul className="revisar" aria-label="Piezas a confirmar">
            {piezas.map((pieza) => (
              <PiezaARevisar
                key={pieza.uuid}
                pieza={pieza}
                revision={revisiones[pieza.uuid]}
                onRevisar={(revision) => {
                  revisar(pieza.uuid, revision)
                }}
              />
            ))}
          </ul>
          <div className="revisar__guardar">
            <FormMessage message={guardar.error?.message} />
            <Button
              className="button--primary button--large button--block"
              disabled={marcadas === 0 || guardar.isPending}
              onClick={() => {
                guardar.mutate()
              }}
            >
              {marcadas === 0
                ? 'Marcá lo que revisaste'
                : `Guardar ${cuantasPiezas(marcadas)} de ${String(piezas.length)}`}
            </Button>
          </div>
        </>
      )}
    </Screen>
  )
}

function Fotos({ fotos }: { fotos: SugeridasDelVehiculo['vehiculo']['fotos'] }) {
  if (fotos.length === 0) return null
  return (
    <ul className="sugeridas__fotos" aria-label="Fotos del vehículo">
      {fotos.map(({ uuid, url, url_miniatura }, indice) => (
        <li key={uuid}>
          <a href={urlDeArchivo(url)} target="_blank" rel="noreferrer">
            <img
              src={urlDeArchivo(url_miniatura)}
              alt={`Foto ${String(indice + 1)} del vehículo`}
            />
          </a>
        </li>
      ))}
    </ul>
  )
}
