import { Link } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { rutaDeAutorizacion } from '../session/navegacionDeSesion'
import type { Autorizacion, Bandeja } from './autorizacionesApi'
import { EstadoDelPedido } from './EstadoDelPedido'
import { ResponderPedido } from './ResponderPedido'

interface PedidosTablaProps {
  bandeja: Bandeja
  pedidos: readonly Autorizacion[]
  onDone: (message: string) => void
}

const queSePide: Column<Autorizacion> = {
  header: 'Qué se pide',
  cell: ({ uuid, resumen, motivo }) => (
    <>
      <Link to={rutaDeAutorizacion(uuid)}>{resumen}</Link>
      <p className="pedido__detalle">Motivo: {motivo}</p>
    </>
  ),
}
const cuandoSePidio: Column<Autorizacion> = {
  header: 'Cuándo',
  cell: ({ solicitada_at }) => cuando(solicitada_at),
}

export function PedidosTabla({ bandeja, pedidos, onDone }: PedidosTablaProps) {
  const columnas: readonly Column<Autorizacion>[] =
    bandeja === 'mias'
      ? [
          queSePide,
          cuandoSePidio,
          { header: 'Estado', cell: (pedido) => <EstadoDelPedido autorizacion={pedido} /> },
        ]
      : [
          queSePide,
          { header: 'Quién lo pide', cell: ({ solicitada_por }) => solicitada_por.nombre },
          cuandoSePidio,
          {
            header: 'Tu respuesta',
            cell: (pedido) => <ResponderPedido autorizacion={pedido} onDone={onDone} />,
          },
        ]
  return (
    <DataTable
      label={bandeja === 'mias' ? 'Lo que pediste' : 'Esperan tu respuesta'}
      columns={columnas}
      rows={pedidos}
      rowKey={({ uuid }) => uuid}
    />
  )
}
