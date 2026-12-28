import { useState } from 'react'
import { pesos } from '@/shared/format/dinero'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Pagination } from '@/shared/ui/Pagination'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { OrdenDePago } from '../api/pagosApi'
import { nombreDeFactura } from './facturaForm'
import { useOrdenesDePago } from './usePagos'

const COLUMNAS: readonly Column<OrdenDePago>[] = [
  { header: 'Orden', cell: ({ numero }) => numero },
  { header: 'Fecha', cell: (orden) => fecha(orden.fecha) },
  { header: 'Proveedor', cell: ({ compania }) => compania?.razon_social ?? '—' },
  {
    header: 'Facturas',
    cell: ({ facturas }) => (
      <ul className="casos-lista">
        {facturas.map(({ uuid, tipo_comprobante, numero, importe }) => (
          <li key={uuid}>
            {nombreDeFactura(tipo_comprobante, numero)}: {pesos(importe)}
          </li>
        ))}
      </ul>
    ),
  },
  { header: 'Total', cell: ({ importe_total }) => pesos(importe_total) },
  { header: 'Medio', cell: ({ medio }) => medio },
  {
    header: 'Comprobante',
    cell: ({ url, numero }) =>
      url === null ? (
        '—'
      ) : (
        <a
          className="data-table__link"
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Abrir el comprobante de la orden ${numero}`}
        >
          Abrir
        </a>
      ),
  },
]

export function OrdenesTab() {
  const [pagina, setPagina] = useState(1)
  const ordenes = useOrdenesDePago(pagina)
  if (ordenes.isPending) return <LoadingState label="Cargando las órdenes de pago…" />
  if (ordenes.isError) {
    return <QueryProblem error={ordenes.error} onRetry={() => void ordenes.refetch()} />
  }
  const { items, lastPage } = ordenes.data
  return (
    <>
      {items.length === 0 ? (
        <EmptyState
          title="Todavía no hay órdenes de pago"
          description="Se arman eligiendo las facturas que se pagan."
        />
      ) : (
        <DataTable
          label="Órdenes de pago"
          columns={COLUMNAS}
          rows={items}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination page={pagina} lastPage={lastPage} onChange={setPagina} />
    </>
  )
}
