import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { Envio } from '../api/avisosApi'

const COLUMNAS: readonly Column<Envio>[] = [
  {
    header: 'Qué se avisó',
    cell: ({ asunto, cuerpo }) => (
      <>
        {asunto}
        <span className="data-table__muted casos-cuerpo">{cuerpo}</span>
      </>
    ),
  },
  { header: 'A quién', cell: ({ email }) => email ?? '—' },
  {
    header: 'Cuándo',
    cell: ({ enviado_at, creado_at }) => cuando(enviado_at ?? creado_at),
  },
  {
    header: 'Estado',
    cell: ({ estado }) => <EstadoDelEnvio estado={estado} />,
  },
]

function EstadoDelEnvio({ estado }: { estado: string }) {
  if (estado === 'pendiente') return <Chip tone="warning">Por salir</Chip>
  if (estado === 'fallido') return <Chip tone="danger">No salió</Chip>
  return <Chip tone="success">Enviado</Chip>
}

/** Qué se avisó, a quién y cuándo (§6.1). */
export function EnviosTabla({ envios, label }: { envios: readonly Envio[]; label: string }) {
  return (
    <DataTable
      label={label}
      columns={COLUMNAS}
      rows={envios}
      rowKey={({ creado_at, email, asunto }) => `${creado_at}-${email ?? ''}-${asunto}`}
    />
  )
}
