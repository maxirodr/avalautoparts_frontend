import { Link } from 'react-router'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { FilaDeBandeja } from '../api/bandejaApi'
import { NOMBRE_DEL_CIRCUITO } from '../api/comunes'
import { Semaforo } from '../components/Semaforo'
import { dias, nombreDelVehiculo, rpDe, vencimiento } from '../components/textosDelTramite'
import { rutaDelTramite } from '../rutasDeTramites'

function dondeEsta({ en_deposito, en_camino }: FilaDeBandeja): string {
  if (en_deposito) return 'En el depósito'
  return en_camino ? 'En camino' : 'Todavía no viene'
}

const COLUMNAS: readonly Column<FilaDeBandeja>[] = [
  {
    header: 'RP',
    cell: ({ uuid, vehiculo, urgente }) => (
      <>
        <Link className="data-table__link" to={rutaDelTramite(uuid)}>
          {rpDe(vehiculo?.rp)}
        </Link>{' '}
        {urgente ? <Chip tone="warning">Urgente</Chip> : null}
      </>
    ),
  },
  {
    header: 'Vehículo',
    cell: ({ vehiculo }) => (
      <>
        {nombreDelVehiculo(vehiculo)}
        <span className="data-table__muted">{vehiculo?.dominio}</span>
      </>
    ),
  },
  { header: 'Circuito', cell: ({ circuito }) => NOMBRE_DEL_CIRCUITO[circuito] },
  {
    header: 'En qué paso va',
    cell: (fila) => (
      <>
        <Semaforo color={fila.semaforo} etiqueta={fila.semaforo_etiqueta} />
        <span className="data-table__muted">
          {fila.estado_etiqueta} · hace {dias(fila.dias_en_el_estado)}
          {fila.semaforo === 'rojo' && !fila.documentacion_en_bahia
            ? ' · falta la documentación en Bahía Blanca'
            : ''}
        </span>
      </>
    ),
  },
  { header: 'El vehículo', cell: dondeEsta },
  {
    header: 'Fin de trámite',
    cell: ({ estado, fecha_fin_tramite, dias_para_vencer }) =>
      fecha_fin_tramite === null ? (
        'Sin fecha'
      ) : (
        <>
          {fecha(fecha_fin_tramite)}
          {estado === 'finalizado' || dias_para_vencer === null ? null : (
            <span className="data-table__muted">{vencimiento(dias_para_vencer)}</span>
          )}
        </>
      ),
  },
]

export function TramitesTabla({ filas }: { filas: readonly FilaDeBandeja[] }) {
  return (
    <DataTable
      label="Bajas en trámite"
      columns={COLUMNAS}
      rows={filas}
      rowKey={({ uuid }) => uuid}
    />
  )
}
