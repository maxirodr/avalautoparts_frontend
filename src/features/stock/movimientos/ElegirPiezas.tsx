import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/TextField'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { PiezaALaVista } from '../deposito/DatosDeLaPieza'
import { PiezasParaMarcar } from '../deposito/PiezasParaMarcar'
import { CLAVE_REMITOS, fetchPiezasParaMover } from './remitosApi'

export type Elegidas = ReadonlyMap<string, PiezaALaVista>

interface ElegirPiezasProps {
  /** El lugar del que salen; sin él no se buscan más piezas. */
  origen: string | null
  elegidas: Elegidas
  onCambiar: (elegidas: Elegidas) => void
}

const RP = /^\d{1,9}$/

/**
 * Las piezas que están en el origen y se pueden mandar. Lo marcado queda a la vista aunque se busque otro
 * vehículo: el remito puede llevar piezas de varios.
 */
export function ElegirPiezas({ origen, elegidas, onCambiar }: ElegirPiezasProps) {
  const [texto, setTexto] = useState('')
  const [rp, setRp] = useState<number | null>(null)
  const [formato, setFormato] = useState<string | undefined>()
  const disponibles = useQuery({
    queryKey: [...CLAVE_REMITOS, 'para-mover', origen, rp],
    queryFn: async () => (await fetchPiezasParaMover(origen ?? '', rp)).data,
    enabled: origen !== null,
  })
  const otras = (disponibles.data ?? []).filter(({ uuid }) => !elegidas.has(uuid))
  const lista: readonly PiezaALaVista[] = [...elegidas.values(), ...otras]

  return (
    <section className="elegir-piezas" aria-label="Piezas para mandar">
      <form
        hidden={origen === null}
        className="deposito__buscar"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          const limpio = texto.trim()
          const valido = limpio === '' || RP.test(limpio)
          setFormato(valido ? undefined : 'Tipeá el RP del vehículo, solo números.')
          if (valido) setRp(limpio === '' ? null : Number(limpio))
        }}
      >
        <TextField
          label="RP del vehículo (opcional)"
          hint="Sin RP se ven hasta 100 piezas del lugar."
          inputMode="numeric"
          value={texto}
          error={formato}
          onChange={(event) => {
            setTexto(event.target.value)
          }}
        />
        <Button type="submit" className="button--large">
          Buscar piezas
        </Button>
      </form>
      {origen !== null && disponibles.isPending ? <LoadingState /> : null}
      {disponibles.isError ? (
        <QueryProblem error={disponibles.error} onRetry={() => void disponibles.refetch()} />
      ) : null}
      {disponibles.data !== undefined && lista.length === 0 ? (
        <EmptyState
          title="No hay piezas para mandar desde ahí"
          description="Se mandan las que están en ese lugar y no van en otro remito que todavía no llegó."
        />
      ) : null}
      {lista.length === 0 ? null : (
        <PiezasParaMarcar
          label="Piezas para mandar"
          piezas={lista}
          marcadas={new Set(elegidas.keys())}
          onMarcar={(uuid, marcada) => {
            const nuevas = new Map(elegidas)
            const pieza = lista.find((una) => una.uuid === uuid)
            if (marcada && pieza !== undefined) nuevas.set(uuid, pieza)
            else nuevas.delete(uuid)
            onCambiar(nuevas)
          }}
        />
      )}
    </section>
  )
}
