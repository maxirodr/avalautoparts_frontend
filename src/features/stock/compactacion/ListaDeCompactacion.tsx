import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { rutaDeCompactar } from '../rutasDeStock'
import {
  CLAVE_COMPACTACION,
  fetchCandidatos,
  fetchCompactaciones,
  registrarRetiro,
  type EstadoDeCompactacion,
  type Unidad,
} from './compactacionApi'
import { PERMISOS_DE_RETIRO, PERMISOS_QUE_VEN_CANDIDATOS } from './permisosDeCompactacion'
import { claveDeLaUnidad, nombreDeLaUnidad } from './textos'
import { UnidadEnLaLista } from './UnidadEnLaLista'

export type QueLista = 'candidatos' | EstadoDeCompactacion

const VACIA: Record<QueLista, { title: string; description: string }> = {
  candidatos: {
    title: 'No hay vehículos para compactar',
    description: 'Aparecen acá los vehículos dados de baja que siguen parados en un predio.',
  },
  marcada: {
    title: 'No hay vehículos listos para compactar',
    description: 'Cuando se marca uno, queda acá hasta que se registra que se lo llevaron.',
  },
  esperando_autorizacion: {
    title: 'Ninguno espera autorización',
    description: 'Acá quedan los que tienen algo pendiente hasta que un superior los autoriza.',
  },
  retirada: {
    title: 'Todavía no se llevaron ninguno',
    description: 'Acá quedan los vehículos que ya se llevaron a compactar.',
  },
  no_autorizada: {
    title: 'No hay pedidos sin autorizar',
    description: 'Acá quedan los que un superior no autorizó. Se pueden volver a pedir.',
  },
}

interface ListaDeCompactacionProps {
  cuales: QueLista
  onAviso: (mensaje: string | null) => void
}

/** Los candidatos, o lo ya marcado según su estado. De lo marcado se registra que se lo llevaron. */
export function ListaDeCompactacion({ cuales, onAviso }: ListaDeCompactacionProps) {
  const queryClient = useQueryClient()
  const veElDetalle = useCanAny(PERMISOS_QUE_VEN_CANDIDATOS)
  const retira = useCanAny(PERMISOS_DE_RETIRO)
  const [pagina, setPagina] = useState(1)
  const [aRetirar, setARetirar] = useState<Unidad | null>(null)
  const lista = useQuery({
    queryKey: [...CLAVE_COMPACTACION, 'lista', cuales, pagina],
    queryFn: () =>
      cuales === 'candidatos' ? fetchCandidatos(pagina) : fetchCompactaciones(cuales, pagina),
    placeholderData: keepPreviousData,
  })
  const retirar = useMutation({
    mutationFn: (uuid: string) => registrarRetiro(uuid),
    onSuccess: ({ message }) => {
      onAviso(message)
      setARetirar(null)
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLAVE_COMPACTACION }),
  })

  if (lista.isPending) return <LoadingState />
  if (lista.isError)
    return <QueryProblem error={lista.error} onRetry={() => void lista.refetch()} />
  const { items, lastPage } = lista.data
  return (
    <>
      {items.length === 0 ? (
        <EmptyState {...VACIA[cuales]} />
      ) : (
        <ul className="compactacion__lista" aria-label="Vehículos">
          {items.map((unidad) => (
            <UnidadEnLaLista key={claveDeLaUnidad(unidad)} unidad={unidad}>
              {veElDetalle && unidad.caso_uuid !== null ? (
                <Link className="button-link" to={rutaDeCompactar(unidad.caso_uuid)}>
                  Ver el detalle
                </Link>
              ) : null}
              {retira && unidad.compactacion?.estado === 'marcada' ? (
                <Button
                  className="button--primary button--large"
                  aria-label={`Registrar que se lo llevaron: ${nombreDeLaUnidad(unidad)}`}
                  onClick={() => {
                    onAviso(null)
                    retirar.reset()
                    setARetirar(unidad)
                  }}
                >
                  Registrar que se lo llevaron
                </Button>
              ) : null}
            </UnidadEnLaLista>
          ))}
        </ul>
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
      {aRetirar?.compactacion == null ? null : (
        <ConfirmDialog
          title={`¿Se llevaron ${nombreDeLaUnidad(aRetirar)}?`}
          description="Al registrarlo, el lugar que ocupa queda libre y lo que tenía puesto se da por compactado. No tiene vuelta atrás."
          confirmLabel="Sí, se lo llevaron"
          pending={retirar.isPending}
          error={retirar.error?.message}
          onConfirm={() => {
            if (aRetirar.compactacion !== null) retirar.mutate(aRetirar.compactacion.uuid)
          }}
          onClose={() => {
            setARetirar(null)
          }}
        />
      )}
    </>
  )
}
