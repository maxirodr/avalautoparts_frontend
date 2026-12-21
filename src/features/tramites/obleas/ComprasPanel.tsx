import { useState } from 'react'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Pagination } from '@/shared/ui/Pagination'
import { urlDelArchivo } from '../api/comunes'
import { NOMBRE_DEL_TIPO, type CompraDeObleas } from '../api/obleasApi'
import { LlegadaDialog } from './LlegadaDialog'
import { useCompras } from './useObleas'

interface ComprasPanelProps {
  lleva: boolean
  onHecho: (mensaje: string | null) => void
}

export function ComprasPanel({ lleva, onHecho }: ComprasPanelProps) {
  const [pagina, setPagina] = useState(1)
  const [llegando, setLlegando] = useState<CompraDeObleas | null>(null)
  const compras = useCompras(pagina)
  const filas = compras.data?.items ?? []
  const columnas: Column<CompraDeObleas>[] = [
    { header: 'Compra', cell: ({ comprada_el }) => fecha(comprada_el) },
    { header: 'Tipo', cell: ({ tipo }) => NOMBRE_DEL_TIPO[tipo] },
    {
      header: 'Llegaron',
      cell: ({ llegaron, compradas, llegada_el }) => (
        <>
          {llegaron} de {compradas}
          <span className="data-table__muted">
            {llegada_el === null ? 'Todavía ninguna' : `La última, el ${fecha(llegada_el)}`}
          </span>
        </>
      ),
    },
    {
      header: 'Comprobante',
      cell: ({ comprobante_uuid, observacion }) => (
        <>
          {comprobante_uuid === null ? (
            '—'
          ) : (
            <a
              className="data-table__link"
              href={urlDelArchivo(comprobante_uuid)}
              target="_blank"
              rel="noreferrer"
            >
              Abrir
            </a>
          )}
          <span className="data-table__muted">{observacion}</span>
        </>
      ),
    },
  ]
  if (lleva) {
    columnas.push({
      header: 'Registrar',
      cell: (compra) => (
        <Button
          aria-label={`Llegaron obleas de la compra del ${fecha(compra.comprada_el)}`}
          onClick={() => {
            onHecho(null)
            setLlegando(compra)
          }}
        >
          Llegaron obleas
        </Button>
      ),
    })
  }

  return (
    <section className="tramite-panel" aria-label="Compras al ente">
      <h2>Compras al ente</h2>
      <FormMessage message={compras.error?.message} />
      {compras.isSuccess && filas.length === 0 ? <p>Todavía no se registró ninguna.</p> : null}
      {filas.length === 0 ? null : (
        <DataTable
          label="Compras al ente"
          columns={columnas}
          rows={filas}
          rowKey={({ uuid }) => uuid}
        />
      )}
      <Pagination page={pagina} lastPage={compras.data?.lastPage ?? 1} onChange={setPagina} />
      {llegando === null ? null : (
        <LlegadaDialog
          compra={llegando}
          onClose={() => {
            setLlegando(null)
          }}
          onHecho={(mensaje) => {
            setLlegando(null)
            onHecho(mensaje)
          }}
        />
      )}
    </section>
  )
}
