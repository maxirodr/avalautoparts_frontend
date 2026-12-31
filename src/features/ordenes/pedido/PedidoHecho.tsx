import { Link } from 'react-router'
import { RUTA_STOCK } from '@/features/stock/rutasDeStock'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { Orden } from '../api/ordenesApi'
import { RUTA_ORDENES } from '../rutasDeOrdenes'
import { ESTADO_DE_LA_ORDEN, nombreDeLaPieza } from '../textos'

interface PedidoHechoProps {
  orden: Orden
  mensaje: string | null
  /** Se pidió con la marca «cliente esperando». */
  pidioUrgente: boolean
  veSusOrdenes: boolean
}

/** Cómo quedó el pedido, en palabras del servidor: salió al predio, espera el auto o espera una autorización. */
export function PedidoHecho({ orden, mensaje, pidioUrgente, veSusOrdenes }: PedidoHechoProps) {
  const estado = ESTADO_DE_LA_ORDEN[orden.estado]
  return (
    <section className="ordenes-tarjeta" aria-label="Pedido cargado">
      <FormMessage tone="success" message={mensaje ?? 'Pedido cargado.'} />
      <p className="ordenes-tarjeta__titulo">
        <strong>{nombreDeLaPieza(orden.pieza)}</strong>
        <Chip tone={estado.tono}>{estado.texto}</Chip>
        {orden.cliente_esperando ? <Chip tone="danger">Cliente esperando</Chip> : null}
      </p>
      <p>
        {orden.area_etiqueta}
        {orden.dirigida_a === null ? null : ` · para ${orden.dirigida_a.nombre}`}
      </p>
      <FormMessage
        tone="info"
        message={
          pidioUrgente && !orden.cliente_esperando
            ? 'Salió como normal: la marca «cliente esperando» espera la autorización de un superior.'
            : undefined
        }
      />
      <div className="consulta__acciones">
        {veSusOrdenes ? (
          <Link className="button-link button-link--primary" to={RUTA_ORDENES}>
            Ver mis órdenes
          </Link>
        ) : null}
        <Link className="button-link" to={RUTA_STOCK}>
          Volver a la consulta de stock
        </Link>
      </div>
    </section>
  )
}
