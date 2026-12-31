import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { RUTA_STOCK } from '@/features/stock/rutasDeStock'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { CLAVE_CONSULTAS } from '../api/consultasApi'
import { CLAVE_ORDENES, type Orden } from '../api/ordenesApi'
import { claveDeOpciones, fetchOpcionesDelPedido } from '../api/pedidoApi'
import { PERMISOS_DEL_TABLERO } from '../permisosDeOrdenes'
import { rutaDeConsulta } from '../rutasDeOrdenes'
import { nombreDelVehiculo } from '../textos'
import { ConsultarAlBuscadorDialog } from './ConsultarAlBuscadorDialog'
import { FormularioDelPedido } from './FormularioDelPedido'
import { PedidoHecho } from './PedidoHecho'
import '../ordenes.css'

interface Hecho {
  orden: Orden
  mensaje: string | null
  pidioUrgente: boolean
}

/** Pedir una orden de desarme o consultar al buscador (C.5), siempre desde una pieza de un vehículo. */
export function PedidoPage() {
  const [parametros] = useSearchParams()
  const caso = parametros.get('caso') ?? ''
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const consultaPermitida = useCan('ordenes.consultar')
  const veSusOrdenes = useCanAny(PERMISOS_DEL_TABLERO)
  const [hecho, setHecho] = useState<Hecho | null>(null)
  const [aConsultar, setAConsultar] = useState<string | null>(null)
  const opciones = useQuery({
    queryKey: claveDeOpciones(caso),
    queryFn: async () => (await fetchOpcionesDelPedido(caso)).data,
    enabled: caso !== '',
  })

  if (caso === '') {
    return (
      <Screen
        title="Pedir una orden de desarme"
        lead="Del mostrador al predio, sin pasos en el medio"
      >
        <EmptyState
          title="Elegí primero la pieza"
          description="El pedido se arma desde la pieza: buscala en la consulta de stock y abrí su ficha."
          action={<Link to={RUTA_STOCK}>Ir a la consulta de stock</Link>}
        />
      </Screen>
    )
  }
  if (opciones.isPending) return <LoadingState label="Cargando el vehículo…" />
  if (opciones.isError) {
    return <QueryProblem error={opciones.error} onRetry={() => void opciones.refetch()} />
  }
  const { data } = opciones
  const piezaAConsultar = data.piezas.find((pieza) => pieza.uuid === aConsultar)

  return (
    <Screen
      title="Pedir una orden de desarme"
      lead="Del mostrador al predio, sin pasos en el medio"
    >
      <section className="ordenes-tarjeta" aria-label="Vehículo">
        {data.vehiculo.rp === null ? null : <p className="ordenes-rp">RP {data.vehiculo.rp}</p>}
        <p>{nombreDelVehiculo(data.vehiculo)}</p>
        <p className="ordenes-donde">
          Dónde está: {data.donde_esta ?? data.ubicacion ?? 'todavía en ningún lugar'}
        </p>
      </section>
      <FormMessage message={data.bloqueo} />
      {hecho !== null ? (
        <PedidoHecho {...hecho} veSusOrdenes={veSusOrdenes} />
      ) : data.piezas.length === 0 ? (
        <EmptyState
          title="Este vehículo no tiene piezas puestas para pedir"
          description="Solo se pide el desarme de lo que sigue en el vehículo."
          action={<Link to={RUTA_STOCK}>Volver a la consulta de stock</Link>}
        />
      ) : (
        <FormularioDelPedido
          opciones={data}
          piezaInicial={parametros.get('pieza') ?? ''}
          consulta={parametros.get('consulta')}
          onPedido={(orden, mensaje, pidioUrgente) => {
            void queryClient.invalidateQueries({ queryKey: CLAVE_ORDENES })
            void queryClient.invalidateQueries({ queryKey: CLAVE_CONSULTAS })
            void queryClient.invalidateQueries({ queryKey: claveDeOpciones(caso) })
            setHecho({ orden, mensaje, pidioUrgente })
          }}
          onConsultar={consultaPermitida ? setAConsultar : undefined}
        />
      )}
      {piezaAConsultar === undefined ? null : piezaAConsultar.catalogo_uuid === null ? (
        <FormMessage message="Esa pieza no figura en el catálogo: no se puede consultar." />
      ) : (
        <ConsultarAlBuscadorDialog
          caso={caso}
          pieza={{ ...piezaAConsultar, catalogo_uuid: piezaAConsultar.catalogo_uuid }}
          onEnviada={(consulta) => {
            void queryClient.invalidateQueries({ queryKey: CLAVE_CONSULTAS })
            void navigate(rutaDeConsulta(consulta.uuid))
          }}
          onClose={() => {
            setAConsultar(null)
          }}
        />
      )}
    </Screen>
  )
}
