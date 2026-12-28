import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { DocumentoDelCaso, FichaDelCaso } from '../api/fichaApi'

interface Renglon {
  clave: string
  nombre: string
  cargado: DocumentoDelCaso | null
}

/** Los que faltan y los cargados, en una sola lista. */
const renglonesDe = ({ documentos, documentos_faltantes }: FichaDelCaso): Renglon[] => [
  ...documentos_faltantes.map(({ codigo, nombre }) => ({ clave: codigo, nombre, cargado: null })),
  ...documentos.map((doc) => ({ clave: doc.uuid, nombre: doc.tipo.nombre, cargado: doc })),
]

const COLUMNAS: readonly Column<Renglon>[] = [
  {
    header: 'Documento del caso',
    cell: ({ nombre, cargado }) => (
      <>
        {nombre}
        <span className="data-table__muted">{cargado?.observacion}</span>
      </>
    ),
  },
  { header: 'Quién lo subió', cell: ({ cargado }) => cargado?.subido_por ?? '—' },
  {
    header: 'Cuándo',
    cell: ({ cargado }) => (cargado === null ? '—' : cuando(cargado.subido_at)),
  },
  {
    header: 'Estado',
    cell: ({ cargado }) =>
      cargado === null ? <Chip tone="danger">Falta</Chip> : <Chip tone="success">Cargado</Chip>,
  },
  {
    header: 'Archivo',
    cell: ({ cargado }) =>
      cargado === null ? (
        '—'
      ) : (
        <a
          className="data-table__link"
          href={cargado.url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Abrir ${cargado.tipo.nombre}`}
        >
          Abrir
        </a>
      ),
  },
]

export function DocumentosTabla({ caso }: { caso: FichaDelCaso }) {
  return (
    <DataTable
      label="Documentos del caso"
      columns={COLUMNAS}
      rows={renglonesDe(caso)}
      rowKey={({ clave }) => clave}
    />
  )
}
