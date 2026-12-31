import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { ValidationError } from '@/shared/api/apiErrors'
import { mensajeGeneral } from '@/shared/forms/mensajeGeneral'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { SelectField } from '@/shared/ui/SelectField'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { rutaDeRemito } from '../rutasDeStock'
import { ElegirPiezas, type Elegidas } from './ElegirPiezas'
import { armarRemito, claveDelRemito, CLAVE_REMITOS } from './remitosApi'
import { useLugaresDeRemito } from './useLugaresDeRemito'
import '../deposito/deposito.css'
import './movimientos.css'

const NINGUNA: Elegidas = new Map()

/** Armar un remito (C.4): de dónde sale, a dónde va y qué piezas lleva. Queda en preparación. */
export function ArmarRemitoPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const sucursal = usePerfil()?.sucursal?.uuid ?? ''
  const lugares = useLugaresDeRemito()
  const [uuid] = useState(() => crypto.randomUUID())
  const [origenElegido, setOrigen] = useState<string | null>(null)
  const [destino, setDestino] = useState('')
  const [elegidas, setElegidas] = useState<Elegidas>(NINGUNA)
  const [falta, setFalta] = useState<{ destino?: string; piezas?: string }>({})
  const opciones = (lugares.data ?? []).map(({ uuid: value, nombre }) => ({ value, label: nombre }))
  // Sale del lugar de la sesión, salvo que se elija otro.
  const origen = origenElegido ?? (opciones.some(({ value }) => value === sucursal) ? sucursal : '')
  const armar = useMutation({
    mutationFn: () => armarRemito({ uuid, origen, destino, piezas: [...elegidas.keys()] }),
    onSuccess: async ({ data }) => {
      queryClient.setQueryData(claveDelRemito(data.uuid), data)
      await queryClient.invalidateQueries({ queryKey: [...CLAVE_REMITOS, 'lista'] })
      await navigate(rutaDeRemito(data.uuid))
    },
  })
  const delServidor = armar.error instanceof ValidationError ? armar.error.fieldErrors : {}

  if (lugares.isPending) return <LoadingState />
  if (lugares.isError) {
    return <QueryProblem error={lugares.error} onRetry={() => void lugares.refetch()} />
  }
  return (
    <Screen
      title="Armar un remito"
      lead="Elegí de dónde sale, a dónde va y qué piezas lleva. Queda en preparación hasta que lo despaches: recién ahí toma su número."
    >
      <div className="movimientos__filtros">
        <SelectField
          label="Sale de"
          placeholder="Elegí de dónde sale"
          options={opciones}
          value={origen}
          error={delServidor.origen?.[0]}
          onChange={(event) => {
            setOrigen(event.target.value)
            setElegidas(NINGUNA)
            if (event.target.value === destino) setDestino('')
          }}
        />
        <SelectField
          label="Va a"
          placeholder="Elegí a dónde va"
          options={opciones.filter(({ value }) => value !== origen)}
          value={destino}
          error={falta.destino ?? delServidor.destino?.[0]}
          onChange={(event) => {
            setDestino(event.target.value)
          }}
        />
      </div>
      {origen === '' ? null : (
        <ElegirPiezas key={origen} origen={origen} elegidas={elegidas} onCambiar={setElegidas} />
      )}
      {origen === '' ? null : (
        <div className="deposito__acciones">
          <p className="deposito__cuenta" role="status">
            {elegidas.size === 1 ? '1 pieza marcada' : `${String(elegidas.size)} piezas marcadas`}
          </p>
          <FormMessage message={falta.piezas ?? delServidor.piezas?.[0]} />
          <FormMessage message={mensajeGeneral(armar.error, ['origen', 'destino', 'piezas'])} />
          <Button
            className="button--primary button--large button--block"
            disabled={armar.isPending}
            onClick={() => {
              const faltan = {
                ...(destino === '' ? { destino: 'Elegí a dónde va.' } : {}),
                ...(elegidas.size === 0 ? { piezas: 'Marcá al menos una pieza.' } : {}),
              }
              setFalta(faltan)
              if (Object.keys(faltan).length === 0) armar.mutate()
            }}
          >
            {armar.isPending ? 'Armando…' : 'Armar el remito'}
          </Button>
        </div>
      )}
    </Screen>
  )
}
