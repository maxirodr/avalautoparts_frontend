import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import {
  CLAVE_ORDENES,
  CLAVE_TRABAJO,
  fetchTrabajoDelDia,
  marcarLista,
  tomarOrden,
  type Orden,
} from '../api/ordenesApi'
import { ConsultasPorResponder } from './ConsultasPorResponder'
import { OrdenParaHacer } from './OrdenParaHacer'
import { RechazarOrdenDialog } from './RechazarOrdenDialog'
import '../ordenes.css'

const CADA_MEDIO_MINUTO = 30_000

/** «Mi trabajo de hoy» (C.5): la misma pantalla para el buscador y el desarmador, cada uno con lo que le toca. */
export function TrabajoDelDiaPage() {
  const perfil = usePerfil()
  const queryClient = useQueryClient()
  const trabaja = useCan('ordenes.trabajar')
  const rechaza = useCan('ordenes.rechazar')
  const [aviso, setAviso] = useState<string | null>(null)
  const [aRechazar, setARechazar] = useState<Orden | null>(null)
  const trabajo = useQuery({
    queryKey: CLAVE_TRABAJO,
    queryFn: async () => (await fetchTrabajoDelDia()).data,
    // Lo que piden desde el mostrador aparece solo.
    refetchInterval: CADA_MEDIO_MINUTO,
  })
  const alTerminar = async (mensaje: string | null) => {
    setAviso(mensaje)
    await queryClient.invalidateQueries({ queryKey: CLAVE_TRABAJO })
    void queryClient.invalidateQueries({ queryKey: CLAVE_ORDENES })
  }
  const avanzar = useMutation({
    mutationFn: ({ orden, paso }: { orden: string; paso: 'tomar' | 'lista' }) =>
      paso === 'tomar' ? tomarOrden(orden) : marcarLista(orden),
    onMutate: () => {
      setAviso(null)
    },
    onSuccess: ({ message }) => alTerminar(message),
  })

  if (trabajo.isPending) return <LoadingState label="Cargando tu trabajo de hoy…" />
  if (trabajo.isError) {
    return <QueryProblem error={trabajo.error} onRetry={() => void trabajo.refetch()} />
  }
  const { consultas, ordenes, en_curso: enCurso } = trabajo.data
  const nada = consultas.length + ordenes.length + enCurso.length === 0
  const botones = (orden: Orden, paso: 'tomar' | 'lista') => (
    <>
      {trabaja ? (
        <Button
          className="button--primary button--large"
          disabled={avanzar.isPending}
          onClick={() => {
            avanzar.mutate({ orden: orden.uuid, paso })
          }}
        >
          {paso === 'tomar' ? 'La hago' : 'Lista'}
        </Button>
      ) : null}
      {rechaza ? (
        <Button
          className="button--danger button--large"
          onClick={() => {
            setAviso(null)
            setARechazar(orden)
          }}
        >
          Rechazar
        </Button>
      ) : null}
    </>
  )
  const lista = (titulo: string, cuales: readonly Orden[], paso: 'tomar' | 'lista') =>
    cuales.length === 0 ? null : (
      <section aria-label={titulo}>
        <h2 className="trabajo__titulo">{titulo}</h2>
        <ul className="ordenes-lista">
          {cuales.map((orden) => (
            <OrdenParaHacer
              key={orden.uuid}
              orden={orden}
              esParaMi={perfil !== null && orden.dirigida_a?.uuid === perfil.uuid}
            >
              {botones(orden, paso)}
            </OrdenParaHacer>
          ))}
        </ul>
      </section>
    )

  return (
    <Screen
      title="Mi trabajo de hoy"
      {...(perfil?.sucursal ? { lead: perfil.sucursal.nombre } : {})}
    >
      <dl className="trabajo__resumen" aria-label="Resumen del día">
        <Numero nombre="Órdenes pendientes" valor={ordenes.length + enCurso.length} />
        <Numero nombre="Con cliente esperando" valor={trabajo.data.cliente_esperando} />
        <Numero nombre="Terminadas hoy" valor={trabajo.data.terminadas_hoy} />
      </dl>
      <FormMessage tone="success" message={aviso} />
      <FormMessage message={avanzar.error?.message} />
      {nada ? (
        <EmptyState
          title="No tenés nada pendiente"
          description="Las órdenes y las consultas del lugar donde trabajás hoy aparecen acá apenas las piden."
        />
      ) : null}
      <ConsultasPorResponder consultas={consultas} />
      {lista('Las que estoy haciendo', enCurso, 'lista')}
      {lista('Para hacer', ordenes, 'tomar')}
      {aRechazar === null ? null : (
        <RechazarOrdenDialog
          orden={aRechazar}
          onRechazada={(orden, mensaje) => {
            setARechazar(null)
            const ajuste = orden.rechazo?.ajuste_etiqueta ?? null
            void alTerminar([mensaje, ajuste].filter((parte) => parte !== null).join(' '))
          }}
          onClose={() => {
            setARechazar(null)
          }}
        />
      )}
    </Screen>
  )
}

function Numero({ nombre, valor }: { nombre: string; valor: number }) {
  return (
    <div>
      <dt>{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  )
}
