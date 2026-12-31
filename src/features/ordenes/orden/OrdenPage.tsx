import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { rutaDeAutorizacion } from '@/features/identidad/session/navegacionDeSesion'
import { cuando } from '@/shared/format/cuando'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { claveDeOrden, fetchOrden, type Orden } from '../api/ordenesApi'
import {
  PERMISOS_DE_MOVIMIENTOS,
  PERMISOS_DEL_TABLERO,
  PERMISOS_QUE_VEN_CONSULTAS,
} from '../permisosDeOrdenes'
import { RUTA_MOVIMIENTOS_DE_VEHICULOS, RUTA_ORDENES, rutaDeConsulta } from '../rutasDeOrdenes'
import { EstadoDeLaOrden } from '../tablero/EstadoDeLaOrden'
import { dondeEsta, haceCuanto, nombreDeLaPieza, nombreDelVehiculo } from '../textos'
import '../ordenes.css'

/** Una orden de desarme sola: a donde lleva el pedido de autorización que espera sobre ella. */
export function OrdenPage() {
  const { orden: uuid = '' } = useParams()
  const veElTablero = useCanAny(PERMISOS_DEL_TABLERO)
  const veConsultas = useCanAny(PERMISOS_QUE_VEN_CONSULTAS)
  const orden = useQuery({
    queryKey: claveDeOrden(uuid),
    queryFn: async () => (await fetchOrden(uuid)).data,
  })
  if (orden.isPending) return <LoadingState label="Cargando la orden…" />
  if (orden.isError) {
    return <QueryProblem error={orden.error} onRetry={() => void orden.refetch()} />
  }
  const { data } = orden
  const rp = data.vehiculo?.rp ?? null
  return (
    <Screen
      title={nombreDeLaPieza(data.pieza)}
      lead="Orden de desarme"
      actions={
        veElTablero ? (
          <Link className="button-link" to={RUTA_ORDENES}>
            Todas las órdenes
          </Link>
        ) : undefined
      }
    >
      <section className="ordenes-tarjeta" aria-label="Vehículo">
        {rp === null ? null : <p className="ordenes-rp">RP {rp}</p>}
        {data.vehiculo === null ? null : <p>{nombreDelVehiculo(data.vehiculo)}</p>}
        <p className="ordenes-donde">Dónde está: {dondeEsta(data.vehiculo, data.ubicacion)}</p>
      </section>
      <section className="ordenes-tarjeta" aria-label="Estado de la orden">
        <EstadoDeLaOrden orden={data} />
      </section>
      <EsperaAutorizacion orden={data} />
      <EsperaElAuto orden={data} />
      <dl className="ordenes-datos" aria-label="Datos de la orden">
        <Dato nombre="Equipo" valor={data.area_etiqueta} />
        {data.pieza.condicion_entrega === null ? null : (
          <Dato nombre="Cómo se entrega" valor={data.pieza.condicion_entrega} />
        )}
        <Dato
          nombre="La pidió"
          valor={`${data.vendedor?.nombre ?? '—'} · hace ${haceCuanto(data.pedida_at)}`}
        />
        {data.cliente_nombre === null ? null : (
          <Dato nombre="Cliente" valor={data.cliente_nombre} />
        )}
        {data.sucursal_retiro === null ? null : (
          <Dato nombre="Se retira en" valor={data.sucursal_retiro} />
        )}
        <Dato
          nombre="Quién la tiene"
          valor={
            data.asignada_a?.nombre ??
            (data.dirigida_a === null ? 'Sin tomar' : `Sin tomar · para ${data.dirigida_a.nombre}`)
          }
        />
        {data.nota === null ? null : <Dato nombre="Nota" valor={`«${data.nota}»`} />}
        {data.lista_at === null ? null : <Dato nombre="Lista" valor={cuando(data.lista_at)} />}
        {data.aviso_stock_omitido ? (
          <Dato
            nombre="Aviso de stock"
            valor="Se pidió con una pieza igual o equivalente ya en el depósito"
          />
        ) : null}
      </dl>
      {data.consulta_uuid !== null && veConsultas ? (
        <p>
          <Link to={rutaDeConsulta(data.consulta_uuid)}>Ver la consulta al buscador</Link>
        </p>
      ) : null}
    </Screen>
  )
}

function EsperaAutorizacion({ orden }: { orden: Orden }) {
  if (orden.autorizaciones_pendientes.length === 0) return null
  return (
    <section className="ordenes-aviso" aria-label="Autorizaciones que espera">
      <p>
        <strong>Espera la autorización de un superior</strong>
      </p>
      <ul className="ordenes-pendientes">
        {orden.autorizaciones_pendientes.map(({ uuid, accion }) => (
          <li key={uuid}>
            {accion}. <Link to={rutaDeAutorizacion(uuid)}>Ver el pedido de autorización</Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function EsperaElAuto({ orden: { movimiento } }: { orden: Orden }) {
  const veLosPedidos = useCanAny(PERMISOS_DE_MOVIMIENTOS)
  if (movimiento === null) return null
  return (
    <section className="ordenes-aviso" aria-label="Pedido a las grúas">
      <p>
        <strong>Pedido a las grúas: {movimiento.estado_etiqueta}</strong>
      </p>
      <p>
        El vehículo está donde no se hace ese desarme. La orden sale sola cuando lo dejen en su
        lugar.
      </p>
      <p>
        Pedido {cuando(movimiento.pedido_at)} ·{' '}
        {movimiento.responsable === null
          ? 'todavía nadie se hizo cargo'
          : `lo lleva ${movimiento.responsable.nombre}`}
        {movimiento.tomado_at === null ? null : ` desde ${cuando(movimiento.tomado_at)}`}
      </p>
      {veLosPedidos ? (
        <Link className="ordenes-enlace" to={RUTA_MOVIMIENTOS_DE_VEHICULOS}>
          Ver los pedidos a las grúas
        </Link>
      ) : null}
    </section>
  )
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div>
      <dt>{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  )
}
