import { Link } from 'react-router'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { CasoEnBandeja } from '../api/casosApi'
import { ChipDeEstado } from '../componentes/ChipDeEstado'
import { nombreDelVehiculo, rpDelCaso } from '../componentes/nombreDelVehiculo'
import { rutaDelCaso } from '../rutasDeCasos'

const COLUMNAS: readonly Column<CasoEnBandeja>[] = [
  {
    header: 'RP',
    cell: ({ uuid, rp }) => (
      <Link className="data-table__link casos-rp" to={rutaDelCaso(uuid)}>
        {rpDelCaso(rp)}
      </Link>
    ),
  },
  {
    header: 'Vehículo',
    cell: ({ vehiculo, tipo_caso }) => (
      <>
        {nombreDelVehiculo(vehiculo)} {vehiculo.anio}
        <span className="data-table__muted">
          {[vehiculo.dominio, tipo_caso?.etiqueta].filter(Boolean).join(' · ')}
        </span>
      </>
    ),
  },
  {
    header: 'Compañía',
    cell: ({ compania, numero_siniestro }) => (
      <>
        {compania?.razon_social ?? 'Sin compañía'}
        {numero_siniestro === null ? null : (
          <span className="data-table__muted">Siniestro {numero_siniestro}</span>
        )}
      </>
    ),
  },
  { header: 'Estado del caso', cell: (caso) => <EstadoDelCaso caso={caso} /> },
  {
    header: 'Trámite',
    cell: ({ tramite }) => (tramite === null ? 'Sin iniciar' : <ChipDeEstado estado={tramite} />),
  },
  { header: 'Dónde está', cell: ({ donde }) => donde ?? 'Sin ubicar' },
  {
    header: 'Falta',
    cell: ({ documentos_faltantes }) =>
      documentos_faltantes.length === 0
        ? 'Nada'
        : documentos_faltantes.map(({ nombre }) => nombre).join(', '),
  },
]

const COLUMNA_DE_PAGO: Column<CasoEnBandeja> = {
  header: 'Pago',
  cell: ({ estado_pago }) =>
    estado_pago === undefined ? null : <ChipDeEstado estado={estado_pago} />,
}

function EstadoDelCaso({ caso }: { caso: CasoEnBandeja }) {
  const { estado, ultimo_movimiento, complicado } = caso
  const enQueEsta = estado.valor === 'activo' ? (ultimo_movimiento ?? estado) : estado
  return (
    <div className="chips">
      <ChipDeEstado estado={enQueEsta} />
      {complicado ? <Chip tone="danger">Caso complicado</Chip> : null}
    </div>
  )
}

interface CasosTablaProps {
  casos: readonly CasoEnBandeja[]
  conPago: boolean
}

export function CasosTabla({ casos, conPago }: CasosTablaProps) {
  return (
    <DataTable
      label="Casos"
      columns={conPago ? [...COLUMNAS, COLUMNA_DE_PAGO] : COLUMNAS}
      rows={casos}
      rowKey={({ uuid }) => uuid}
    />
  )
}
