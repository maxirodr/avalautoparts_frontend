import { Link } from 'react-router'
import { urlDeArchivo } from '@/shared/api/urlDeArchivo'
import { DataTable, type Column } from '@/shared/table/DataTable'
import type { Pieza } from '../api/stockApi'
import { rutaDePieza } from '../rutasDeStock'
import { EstadoDeLaPieza } from './EstadoDeLaPieza'
import { nombreDelVehiculo } from './etiquetas'

const COLUMNAS: readonly Column<Pieza>[] = [
  {
    header: 'Pieza',
    cell: ({ uuid, nombre }) => (
      <Link className="pieza-enlace" to={rutaDePieza(uuid)}>
        {nombre}
      </Link>
    ),
  },
  {
    header: 'Vehículo',
    cell: ({ rp, vehiculo }) => (
      <>
        {rp === null ? null : <strong>RP {rp}</strong>} <span>{nombreDelVehiculo(vehiculo)}</span>
      </>
    ),
  },
  { header: 'Estado', cell: (pieza) => <EstadoDeLaPieza pieza={pieza} /> },
  { header: 'Dónde está', cell: ({ ubicacion }) => ubicacion ?? 'Sin ubicación' },
  { header: 'Oblea', cell: ({ oblea }) => oblea ?? '—' },
  {
    header: 'Foto',
    cell: ({ nombre, foto_url_miniatura }) =>
      foto_url_miniatura === null ? (
        'Sin foto'
      ) : (
        <img
          className="pieza-miniatura"
          src={urlDeArchivo(foto_url_miniatura)}
          alt={`Foto de ${nombre}`}
          loading="lazy"
        />
      ),
  },
]

interface ResultadosDelMostradorProps {
  piezas: readonly Pieza[]
  label?: string
}

export function ResultadosDelMostrador({ piezas, label = 'Piezas' }: ResultadosDelMostradorProps) {
  return <DataTable label={label} columns={COLUMNAS} rows={piezas} rowKey={({ uuid }) => uuid} />
}
