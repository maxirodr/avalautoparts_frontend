import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { Registro } from './actividadApi'
import { detalleLegible } from './detalleDeActividad'
import { nombreDelDispositivo } from './dispositivo'

const RESULTADOS = {
  ok: { texto: 'Hecho', tone: 'success' },
  denegado: { texto: 'Denegado', tone: 'danger' },
  error: { texto: 'Con error', tone: 'danger' },
} as const

function origen({ desde }: Registro): string {
  return [desde.sucursal, nombreDelDispositivo(desde.dispositivo), desde.ip]
    .filter((parte) => parte !== null)
    .join(' · ')
}

function QuePaso({ registro }: { registro: Registro }) {
  const detalle = detalleLegible(registro.detalle)
  return (
    <>
      {registro.descripcion}
      <span className="data-table__muted">{origen(registro)}</span>
      {detalle.length === 0 ? null : (
        <details>
          <summary className="data-table__link">Ver el detalle</summary>
          <ul>
            {detalle.map((renglon) => (
              <li key={renglon}>{renglon}</li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

const COLUMNAS: readonly Column<Registro>[] = [
  { header: 'Cuándo', cell: ({ fecha }) => cuando(fecha) },
  { header: 'Quién', cell: ({ persona }) => persona?.nombre ?? 'Sin identificar' },
  { header: 'Qué pasó', cell: (registro) => <QuePaso registro={registro} /> },
  {
    header: 'Resultado',
    cell: ({ resultado, excepcion }) => {
      const { texto, tone } = RESULTADOS[resultado]
      return (
        <>
          <Chip tone={tone}>{texto}</Chip>{' '}
          {excepcion ? <Chip tone="warning">Excepción</Chip> : null}
        </>
      )
    },
  },
]

export function ActividadTabla({ registros }: { registros: readonly Registro[] }) {
  return (
    <DataTable
      label="Registro de actividad"
      columns={COLUMNAS}
      rows={registros}
      rowKey={({ id }) => id}
    />
  )
}
