import { useState } from 'react'
import { pesos } from '@/shared/format/dinero'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { quitarGasto, type Plata } from '../api/pagosApi'
import { useGuardarPago } from './usePagos'

type Gasto = Plata['gastos'][number]

interface GastosDelCasoProps {
  caso: string
  gastos: readonly Gasto[]
  quita: boolean
  onDone: (mensaje: string) => void
}

export function GastosDelCaso({ caso, gastos, quita, onDone }: GastosDelCasoProps) {
  const [elegido, setElegido] = useState<Gasto | null>(null)
  const quitar = useGuardarPago((gasto: string) => quitarGasto(caso, gasto))
  const columnas: readonly Column<Gasto>[] = [
    {
      header: 'Gasto',
      cell: ({ concepto, tipo }) => (
        <>
          {concepto}
          <span className="data-table__muted">{tipo.etiqueta}</span>
        </>
      ),
    },
    { header: 'Fecha', cell: (gasto) => fecha(gasto.fecha) },
    { header: 'Importe', cell: ({ importe }) => pesos(importe) },
    {
      header: 'Comprobante',
      cell: ({ url, concepto }) =>
        url === null ? (
          '—'
        ) : (
          <a
            className="data-table__link"
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Abrir el comprobante de ${concepto}`}
          >
            Abrir
          </a>
        ),
    },
  ]
  const conQuitar: Column<Gasto> = {
    header: 'Cambios',
    cell: (gasto) => (
      <Button
        aria-label={`Quitar ${gasto.concepto}`}
        onClick={() => {
          quitar.reset()
          setElegido(gasto)
        }}
      >
        Quitar
      </Button>
    ),
  }

  return (
    <section className="casos-parte" aria-labelledby="gastos">
      <h2 id="gastos" className="casos-subtitulo">
        Gastos del vehículo
      </h2>
      {gastos.length === 0 ? (
        <p>Todavía no tiene gastos cargados.</p>
      ) : (
        <DataTable
          label="Gastos del vehículo"
          columns={quita ? [...columnas, conQuitar] : columnas}
          rows={gastos}
          rowKey={({ uuid }) => uuid}
        />
      )}
      {elegido === null ? null : (
        <ConfirmDialog
          title="Quitar el gasto"
          description={`${elegido.concepto}, ${pesos(elegido.importe)}. Deja de sumar en este vehículo.`}
          confirmLabel="Sí, quitarlo"
          pending={quitar.isPending}
          error={quitar.error?.message}
          onConfirm={() => {
            quitar.mutate(elegido.uuid, {
              onSuccess: ({ message }) => {
                setElegido(null)
                onDone(message ?? 'El gasto se quitó.')
              },
            })
          }}
          onClose={() => {
            setElegido(null)
          }}
        />
      )}
    </section>
  )
}
