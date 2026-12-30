import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchSueltas } from './depositoApi'
import { alternar } from './marcadas'
import { PiezasParaMarcar } from './PiezasParaMarcar'
import { CLAVE_DEPOSITO, useRecibir } from './useRecibir'

interface SueltasProps {
  deposito: string
  puedeRecibir: boolean
}

/** Las piezas sueltas de distintos vehículos que bajan de la camioneta: se reciben de a una o varias juntas. */
export function Sueltas({ deposito, puedeRecibir }: SueltasProps) {
  const [pagina, setPagina] = useState(1)
  const [marcadas, setMarcadas] = useState<ReadonlySet<string>>(new Set())
  const sueltas = useQuery({
    queryKey: [...CLAVE_DEPOSITO, 'sueltas', pagina],
    queryFn: () => fetchSueltas(pagina),
    placeholderData: keepPreviousData,
  })
  const recibir = useRecibir(deposito, () => {
    setMarcadas(new Set())
  })

  if (sueltas.isPending) return <LoadingState />
  if (sueltas.isError) {
    return <QueryProblem error={sueltas.error} onRetry={() => void sueltas.refetch()} />
  }
  return (
    <>
      <FormMessage tone="success" message={recibir.data?.message} />
      {sueltas.data.items.length === 0 ? (
        <EmptyState
          title="No hay piezas sueltas por recibir"
          description="Cuando baje una pieza del predio, aparece acá."
        />
      ) : (
        <PiezasParaMarcar
          label="Piezas sueltas"
          piezas={sueltas.data.items}
          marcadas={marcadas}
          onMarcar={
            puedeRecibir
              ? (uuid, marcada) => {
                  setMarcadas((actuales) => alternar(actuales, uuid, marcada))
                }
              : undefined
          }
        />
      )}
      <Pagination page={pagina} lastPage={sueltas.data.lastPage} onChange={setPagina} />
      {puedeRecibir && sueltas.data.items.length > 0 ? (
        <div className="deposito__acciones">
          <FormMessage message={recibir.error?.message} />
          <Button
            className="button--primary button--large button--block"
            disabled={marcadas.size === 0 || recibir.isPending}
            onClick={() => {
              recibir.mutate([...marcadas])
            }}
          >
            Recibir las marcadas
          </Button>
        </div>
      ) : null}
    </>
  )
}
