import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { ValidationError } from '@/shared/api/apiErrors'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextField } from '@/shared/ui/TextField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { rutaDeVehiculo } from '../rutasDeStock'
import { fetchLote } from './depositoApi'
import { PiezasParaMarcar } from './PiezasParaMarcar'
import { CLAVE_DEPOSITO, useRecibir } from './useRecibir'

interface LoteDelVehiculoProps {
  deposito: string
  puedeRecibir: boolean
}

const RP = /^\d{1,9}$/

/** El lote de un mismo vehículo, que llega junto en el carrito: se busca por RP y se recibe de una vez. */
export function LoteDelVehiculo({ deposito, puedeRecibir }: LoteDelVehiculoProps) {
  const [texto, setTexto] = useState('')
  const [rp, setRp] = useState<number | null>(null)
  const [formato, setFormato] = useState<string | undefined>()
  const lote = useQuery({
    queryKey: [...CLAVE_DEPOSITO, 'lote', rp],
    queryFn: async () => (await fetchLote(rp ?? 0)).data,
    enabled: rp !== null,
  })
  const recibir = useRecibir(deposito, () => undefined)
  const faltan = lote.data?.piezas.filter(({ recibida }) => !recibida) ?? []
  const errorDelRp =
    formato ??
    (lote.error instanceof ValidationError
      ? (lote.error.fieldErrors.rp?.[0] ?? lote.error.message)
      : undefined)

  return (
    <>
      <form
        className="deposito__buscar"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const limpio = texto.trim()
          setFormato(RP.test(limpio) ? undefined : 'Tipeá el RP del vehículo, solo números.')
          if (!RP.test(limpio)) return
          if (Number(limpio) === rp) void lote.refetch()
          else setRp(Number(limpio))
        }}
      >
        <TextField
          label="RP del vehículo"
          inputMode="numeric"
          value={texto}
          error={errorDelRp}
          onChange={(event) => {
            setTexto(event.target.value)
          }}
        />
        <Button type="submit" className="button--large">
          Buscar el lote
        </Button>
      </form>
      {rp !== null && lote.isPending ? <LoadingState /> : null}
      {lote.isError && !(lote.error instanceof ValidationError) ? (
        <QueryProblem error={lote.error} onRetry={() => void lote.refetch()} />
      ) : null}
      {lote.data === undefined ? null : (
        <p>
          <Link className="button-link" to={rutaDeVehiculo(lote.data.caso_uuid)}>
            Ver las piezas del vehículo y sus partes
          </Link>
        </p>
      )}
      {lote.data?.piezas.length === 0 ? (
        <EmptyState
          title={`El RP ${String(lote.data.rp)} no tiene piezas por recibir`}
          description="Las que ya están en estantería no aparecen en el lote."
        />
      ) : null}
      {lote.data !== undefined && lote.data.piezas.length > 0 ? (
        <>
          <PiezasParaMarcar
            label={`Lote del RP ${String(lote.data.rp)}`}
            piezas={lote.data.piezas}
            marcadas={new Set()}
            yaEsta={({ recibida }) => (recibida ? 'Recibida' : null)}
          />
          <FormMessage tone="success" message={recibir.data?.message} />
          {puedeRecibir ? (
            <div className="deposito__acciones">
              <FormMessage message={recibir.error?.message} />
              <Button
                className="button--primary button--large button--block"
                disabled={faltan.length === 0 || recibir.isPending}
                onClick={() => {
                  recibir.mutate(faltan.map(({ uuid }) => uuid))
                }}
              >
                Recibir el lote
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </>
  )
}
