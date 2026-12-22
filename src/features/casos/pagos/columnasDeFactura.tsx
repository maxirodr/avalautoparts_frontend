import { pesos } from '@/shared/format/dinero'
import { fecha } from '@/shared/format/fecha'
import type { Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { Factura } from '../api/pagosApi'
import { nombreDeFactura } from './facturaForm'

export const COLUMNAS_DE_FACTURA: readonly Column<Factura>[] = [
  {
    header: 'Factura',
    cell: ({ tipo_comprobante, numero, emisor }) => (
      <>
        {nombreDeFactura(tipo_comprobante, numero)}
        <span className="data-table__muted">{emisor}</span>
      </>
    ),
  },
  { header: 'Fecha', cell: (factura) => fecha(factura.fecha) },
  { header: 'Importe', cell: ({ importe_total }) => pesos(importe_total) },
  {
    header: 'Pago',
    cell: ({ pagada, saldo }) =>
      pagada ? (
        <Chip tone="success">Pagada</Chip>
      ) : (
        <Chip tone="warning">Faltan {pesos(saldo)}</Chip>
      ),
  },
  {
    header: 'Imagen',
    cell: ({ url, tipo_comprobante, numero }) =>
      url === null ? (
        'Sin imagen'
      ) : (
        <a
          className="data-table__link"
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Abrir ${nombreDeFactura(tipo_comprobante, numero)}`}
        >
          Abrir
        </a>
      ),
  },
]
