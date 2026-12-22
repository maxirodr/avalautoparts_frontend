import { DataTable } from '@/shared/table/DataTable'
import type { Factura } from '../api/pagosApi'
import { COLUMNAS_DE_FACTURA } from './columnasDeFactura'

export function FacturasDelCaso({ facturas }: { facturas: readonly Factura[] }) {
  if (facturas.length === 0) return null
  return (
    <DataTable
      label="Facturas del proveedor"
      columns={COLUMNAS_DE_FACTURA}
      rows={facturas}
      rowKey={({ uuid }) => uuid}
    />
  )
}
