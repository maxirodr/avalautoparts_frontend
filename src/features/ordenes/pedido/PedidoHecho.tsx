import { Link } from 'react-router'
import { rutaDeAutorizacion } from '@/features/identidad/session/navegacionDeSesion'
import { RUTA_STOCK } from '@/features/stock/rutasDeStock'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { Orden } from '../api/ordenesApi'
import { RUTA_ORDENES, rutaDeOrden } from '../rutasDeOrdenes'
import { nombreDeLaPieza, TONO_DE_LA_ORDEN } from '../textos'

interface PedidoHechoProps {
  orden: Orden
  mensaje: string | null
  veSusOrdenes: boolean
}

/** Cómo quedó el pedido, en palabras del servidor: salió al predio, espera el auto o espera una autorización. */
export function PedidoHecho({ orden, mensaje, veSusOrdenes }: PedidoHechoProps) {
  return (
    <section className="ordenes-tarjeta" aria-label="Pedido cargado">
      <FormMessage tone="success" message={mensaje ?? 'Pedido cargado.'} />
      <p className="ordenes-tarjeta__titulo">
        <strong>{nombreDeLaPieza(orden.pieza)}</strong>
        <Chip tone={TONO_DE_LA_ORDEN[orden.estado]}>{orden.estado_etiqueta}</Chip>
        {orden.cliente_esperando ? <Chip tone="danger">Cliente esperando</Chip> : null}
      </p>
      <p>
        {orden.area_etiqueta}
        {orden.dirigida_a === null ? null : ` · para ${orden.dirigida_a.nombre}`}
      </p>
      {orden.autorizaciones_pendientes.length === 0 ? null : (
        <ul className="ordenes-pendientes" aria-label="Espera la autorización de un superior">
          {orden.autorizaciones_pendientes.map(({ uuid, accion }) => (
            <li key={uuid}>
              Espera la autorización de un superior: <strong>{accion}</strong>.{' '}
              <Link to={rutaDeAutorizacion(uuid)}>Ver el pedido de autorización</Link>
            </li>
          ))}
        </ul>
      )}
      <FormMessage
        tone="info"
        message={
          orden.aviso_stock_omitido
            ? 'Se pidió con el aviso de stock existente a la vista: quedó registrado.'
            : undefined
        }
      />
      <div className="consulta__acciones">
        {veSusOrdenes ? (
          <>
            <Link className="button-link button-link--primary" to={RUTA_ORDENES}>
              Ver mis órdenes
            </Link>
            <Link className="button-link" to={rutaDeOrden(orden.uuid)}>
              Ver esta orden
            </Link>
          </>
        ) : null}
        <Link className="button-link" to={RUTA_STOCK}>
          Volver a la consulta de stock
        </Link>
      </div>
    </section>
  )
}
