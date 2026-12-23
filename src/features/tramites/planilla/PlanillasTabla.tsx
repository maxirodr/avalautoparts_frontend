import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import { urlDelArchivo } from '../api/comunes'
import type { ResumenDePlanilla } from '../api/planillasApi'

const ESTADO = {
  leida: { tone: 'warning', texto: 'Sin confirmar' },
  aplicada: { tone: 'success', texto: 'Cargada' },
  con_errores: { tone: 'warning', texto: 'Cargada en parte' },
} as const

const COLUMNAS: readonly Column<ResumenDePlanilla>[] = [
  {
    header: 'Planilla',
    cell: ({ nombre, piezas }) => (
      <>
        {nombre ?? 'Planilla del ente'}
        <span className="data-table__muted">{piezas} piezas</span>
      </>
    ),
  },
  {
    header: 'Subida',
    cell: ({ subida_at, subida_por }) =>
      `${cuando(subida_at)}${subida_por === null ? '' : ` · ${subida_por}`}`,
  },
  {
    header: 'Estado',
    cell: ({ estado }) => <Chip tone={ESTADO[estado].tone}>{ESTADO[estado].texto}</Chip>,
  },
  {
    header: 'Imprimir',
    cell: ({ archivo_uuid, nombre }) => (
      <a
        className="data-table__link"
        href={urlDelArchivo(archivo_uuid)}
        target="_blank"
        rel="noreferrer"
        aria-label={`Abrir para imprimir: ${nombre ?? 'planilla del ente'}`}
      >
        Abrir para imprimir
      </a>
    ),
  },
]

/** Las planillas tal como las emitió el ente: el depósito las imprime y pega ahí las obleas. */
export function PlanillasTabla({ planillas }: { planillas: readonly ResumenDePlanilla[] }) {
  return (
    <DataTable
      label="Planillas del ente"
      columns={COLUMNAS}
      rows={planillas}
      rowKey={({ uuid }) => uuid}
    />
  )
}
