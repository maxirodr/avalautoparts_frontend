import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Deposito } from '../depositos/depositosApi'
import { DatosDeLaPieza } from './DatosDeLaPieza'
import { fetchPorUbicar } from './depositoApi'
import { RecibirYEtiquetar } from './RecibirYEtiquetar'
import { CLAVE_DEPOSITO } from './useRecibir'

interface PorUbicarProps {
  deposito: Deposito
  ubica: boolean
  pega: boolean
}

/** Lo recibido que espera su estantería: cada pieza se abre, se etiqueta y se ubica. */
export function PorUbicar({ deposito, ubica, pega }: PorUbicarProps) {
  const [pagina, setPagina] = useState(1)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const porUbicar = useQuery({
    queryKey: [...CLAVE_DEPOSITO, 'por-ubicar', deposito.uuid, pagina],
    queryFn: () => fetchPorUbicar(deposito.uuid, pagina),
    placeholderData: keepPreviousData,
  })
  if (porUbicar.isPending) return <LoadingState />
  if (porUbicar.isError) {
    return <QueryProblem error={porUbicar.error} onRetry={() => void porUbicar.refetch()} />
  }
  const { items, lastPage, total } = porUbicar.data
  const indice = items.findIndex(({ uuid }) => uuid === abierta)
  const pieza = items[indice]
  const trabaja = ubica || pega

  if (trabaja && pieza !== undefined) {
    return (
      <>
        <Button
          className="button--link"
          onClick={() => {
            setAbierta(null)
          }}
        >
          Volver a la lista
        </Button>
        <p className="deposito__cuenta">{`Pieza ${String(indice + 1)} de ${String(total)} por ubicar`}</p>
        <RecibirYEtiquetar
          key={pieza.uuid}
          pieza={pieza}
          deposito={deposito}
          ubica={ubica}
          pega={pega}
          onListo={(mensaje) => {
            setAviso(mensaje)
            setAbierta(null)
          }}
        />
      </>
    )
  }
  return (
    <>
      <FormMessage tone="success" message={aviso} />
      {items.length === 0 ? (
        <EmptyState
          title={`No quedan piezas por ubicar en ${deposito.nombre}`}
          description="Lo que se recibe y todavía no tiene estantería aparece acá."
        />
      ) : (
        <ul className="piezas-de-deposito" aria-label="Piezas por ubicar">
          {items.map((item) => (
            <li key={item.uuid} aria-label={item.nombre}>
              {trabaja ? (
                <button
                  type="button"
                  className="piezas-de-deposito__fila piezas-de-deposito__fila--marcable"
                  onClick={() => {
                    setAviso(null)
                    setAbierta(item.uuid)
                  }}
                >
                  <DatosDeLaPieza pieza={item} />
                </button>
              ) : (
                <div className="piezas-de-deposito__fila">
                  <DatosDeLaPieza pieza={item} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </>
  )
}
