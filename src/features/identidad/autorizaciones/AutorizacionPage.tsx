import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_AUTORIZACIONES } from '../session/navegacionDeSesion'
import { dondeVerlo } from './dondeVerlo'
import { EstadoDelPedido } from './EstadoDelPedido'
import { ResponderPedido } from './ResponderPedido'
import { useAutorizacion } from './useAutorizaciones'
import './autorizaciones.css'

/** Un pedido: a donde lleva su aviso. */
export function AutorizacionPage() {
  const { uuid = '' } = useParams()
  const pedido = useAutorizacion(uuid)
  const [mensaje, setMensaje] = useState<string | null>(null)

  if (pedido.isPending) return <LoadingState label="Cargando el pedido…" />
  if (pedido.isError) {
    return <QueryProblem error={pedido.error} onRetry={() => void pedido.refetch()} />
  }
  const { data } = pedido
  const verlo = dondeVerlo(data)
  return (
    <Screen
      title={data.accion ?? 'Pedido de autorización'}
      lead={data.resumen}
      actions={
        <>
          {verlo === null ? null : (
            <Link className="button-link" to={verlo.ruta}>
              {verlo.texto}
            </Link>
          )}
          <Link className="button-link" to={RUTA_AUTORIZACIONES}>
            Ver todas
          </Link>
        </>
      }
    >
      <FormMessage tone="success" message={mensaje} />
      <dl className="pedido__datos">
        <dt>Estado</dt>
        <dd>
          <EstadoDelPedido autorizacion={data} />
        </dd>
        <dt>Quién lo pide</dt>
        <dd>
          {data.solicitada_por.nombre}, {cuando(data.solicitada_at)}
        </dd>
        <dt>Motivo</dt>
        <dd>{data.motivo}</dd>
        {data.resuelta_por === null || data.resuelta_at === null ? null : (
          <>
            <dt>Quién respondió</dt>
            <dd>
              {data.resuelta_por.nombre}, {cuando(data.resuelta_at)}
            </dd>
          </>
        )}
        {data.motivo_resolucion === null ? null : (
          <>
            <dt>Qué contestó</dt>
            <dd>{data.motivo_resolucion}</dd>
          </>
        )}
      </dl>
      <ResponderPedido autorizacion={data} onDone={setMensaje} />
    </Screen>
  )
}
