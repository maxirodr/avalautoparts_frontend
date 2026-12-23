import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { PiezaDelCatalogo } from '../api/catalogoApi'

interface CatalogoTablaProps {
  piezas: readonly PiezaDelCatalogo[]
  marcadas: ReadonlySet<string>
  /** Sin esto, la tabla solo se mira. */
  onMarcar: ((marcadas: ReadonlySet<string>) => void) | null
}

function cambioProgramado({ cambio_programado: cambio }: PiezaDelCatalogo): string | null {
  if (cambio === null) return null
  return `${cambio.pedida ? 'Se empieza a pedir' : 'Se deja de pedir'} el ${fecha(cambio.desde)}`
}

export function CatalogoTabla({ piezas, marcadas, onMarcar }: CatalogoTablaProps) {
  const marcar = (uuid: string, marcada: boolean) => {
    const nuevas = new Set(marcadas)
    if (marcada) nuevas.add(uuid)
    else nuevas.delete(uuid)
    onMarcar?.(nuevas)
  }
  const columnas: readonly Column<PiezaDelCatalogo>[] = [
    {
      header: 'Pieza',
      cell: ({ uuid, descripcion, requiere_ingeniero }) => (
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={marcadas.has(uuid)}
            disabled={onMarcar === null}
            onChange={(event) => {
              marcar(uuid, event.target.checked)
            }}
          />
          {descripcion}
          {requiere_ingeniero ? ' *' : ''}
        </label>
      ),
    },
    { header: 'Código', cell: ({ codigo }) => codigo ?? '—' },
    { header: 'Clase', cell: ({ clase }) => clase ?? '—' },
    { header: 'Cómo se entrega', cell: ({ condicion_entrega }) => condicion_entrega ?? '—' },
    {
      header: 'Se pide',
      cell: (pieza) => (
        <>
          <Chip tone={pieza.pedida ? 'success' : 'muted'}>{pieza.pedida ? 'Sí' : 'No'}</Chip>
          <span className="data-table__muted">
            {cambioProgramado(pieza) ??
              (pieza.desde === null ? null : `Desde el ${fecha(pieza.desde)}`)}
          </span>
        </>
      ),
    },
  ]
  return (
    <DataTable
      label="Catálogo de piezas"
      columns={columnas}
      rows={piezas}
      rowKey={({ uuid }) => uuid}
    />
  )
}
