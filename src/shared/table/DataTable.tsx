import type { ReactNode } from 'react'
import './dataTable.css'

export interface Column<TRow> {
  header: string
  cell: (row: TRow) => ReactNode
}

interface DataTableProps<TRow> {
  /** Qué lista la tabla, para lectores de pantalla. */
  label: string
  columns: readonly Column<TRow>[]
  rows: readonly TRow[]
  rowKey: (row: TRow) => string | number
}

/** Tabla de un listado; la primera columna encabeza el renglón. En el celular, una tarjeta por renglón. */
export function DataTable<TRow>({ label, columns, rows, rowKey }: DataTableProps<TRow>) {
  return (
    <table className="data-table" aria-label={label}>
      <thead>
        <tr>
          {columns.map(({ header }) => (
            <th key={header} scope="col">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={rowKey(row)}>
            {columns.map(({ header, cell }, index) =>
              index === 0 ? (
                <th key={header} scope="row">
                  {cell(row)}
                </th>
              ) : (
                <td key={header} data-label={header}>
                  {cell(row)}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
