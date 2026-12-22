import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import type { Renglon } from '../api/planillasApi'
import { EmptyState } from '@/shared/ui/states/EmptyState'

const GRUPO = {
  listo: { tone: 'success', texto: 'Listo' },
  a_revisar: { tone: 'warning', texto: 'A revisar' },
  con_error: { tone: 'danger', texto: 'Con error' },
} as const

interface RenglonesTablaProps {
  renglones: readonly Renglon[]
  /** Sin esto, la tabla solo se mira. */
  onElegirPieza: ((renglon: Renglon) => void) | null
}

export function RenglonesTabla({ renglones, onElegirPieza }: RenglonesTablaProps) {
  const columnas: readonly Column<Renglon>[] = [
    {
      header: 'Nº de etiqueta',
      cell: ({ numero }) => <span className="oblea-numero">{numero ?? 'No se lee'}</span>,
    },
    {
      header: 'Pieza',
      cell: ({ pieza, descripcion }) => (
        <>
          {pieza?.descripcion ?? descripcion}
          {pieza !== null && pieza.descripcion !== descripcion ? (
            <span className="data-table__muted">En la planilla: {descripcion}</span>
          ) : null}
        </>
      ),
    },
    {
      header: 'Estado',
      cell: ({ grupo, detalle, cargado }) => (
        <>
          {cargado ? (
            <Chip tone="success">Cargado</Chip>
          ) : (
            <Chip tone={GRUPO[grupo].tone}>{GRUPO[grupo].texto}</Chip>
          )}
          <span className="data-table__muted">{detalle}</span>
        </>
      ),
    },
    {
      header: 'Corregir',
      cell: (renglon) =>
        onElegirPieza === null || renglon.cargado || renglon.grupo !== 'a_revisar' ? (
          '—'
        ) : (
          <Button
            aria-label={`Elegir la pieza del renglón ${renglon.fila}`}
            onClick={() => {
              onElegirPieza(renglon)
            }}
          >
            Elegir la pieza
          </Button>
        ),
    },
  ]
  if (renglones.length === 0) return <EmptyState title="Ninguno" />
  return (
    <DataTable
      label="Renglones de la planilla"
      columns={columnas}
      rows={renglones}
      rowKey={({ fila }) => fila}
    />
  )
}
