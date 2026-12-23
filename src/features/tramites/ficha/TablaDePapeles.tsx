import { useCan } from '@/app/permissions/PermissionsContext'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import { urlDelArchivo, type Papel } from '../api/comunes'
import { SubirPapel } from './SubirPapel'

export interface PapelEsperado {
  tipo: string
  nombre: string
  papel: Papel | undefined
}

interface TablaDePapelesProps {
  label: string
  casoUuid: string | undefined
  papeles: readonly PapelEsperado[]
  onHecho: (mensaje: string | null) => void
}

/** Los papeles que lleva el trámite: el que falta también figura, con el botón para subirlo. */
export function TablaDePapeles({ label, casoUuid, papeles, onHecho }: TablaDePapelesProps) {
  const sube = useCan('casos.documentos')
  const columnas: Column<PapelEsperado>[] = [
    { header: 'Papel', cell: ({ nombre }) => nombre },
    {
      header: 'Estado',
      cell: ({ papel }) =>
        papel === undefined ? (
          <Chip tone="muted">Sin subir</Chip>
        ) : (
          <>
            <Chip tone="success">Cargado</Chip>
            <span className="data-table__muted">{cuando(papel.subido_at)}</span>
          </>
        ),
    },
    {
      header: 'Archivo',
      cell: ({ nombre, papel }) =>
        papel === undefined ? (
          '—'
        ) : (
          <a
            className="data-table__link"
            href={urlDelArchivo(papel.archivo_uuid)}
            target="_blank"
            rel="noreferrer"
            aria-label={`Abrir: ${nombre}`}
          >
            Abrir
          </a>
        ),
    },
  ]
  if (sube && casoUuid !== undefined) {
    columnas.push({
      header: 'Subir',
      cell: ({ tipo, nombre, papel }) => (
        <SubirPapel
          casoUuid={casoUuid}
          tipo={tipo}
          nombre={nombre}
          yaEsta={papel !== undefined}
          onHecho={onHecho}
        />
      ),
    })
  }
  return <DataTable label={label} columns={columnas} rows={papeles} rowKey={({ tipo }) => tipo} />
}
