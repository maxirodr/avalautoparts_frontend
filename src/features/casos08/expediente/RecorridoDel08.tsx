import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import type { Expediente } from '../api/casos08Api'
import type { Carga } from '../componentes/RegistrarDialog'
import { compra, denuncia, transferencia, venta } from '../componentes/cargas'
import { Comprobante } from '../componentes/Comprobante'
import { Parte } from '../componentes/Parte'
import { useProvincias } from './useProvincias'

interface Paso {
  clave: string
  que: string
  detalle: string
  fecha: string
  comprobante: string | null
}

const COLUMNAS: readonly Column<Paso>[] = [
  {
    header: 'Qué pasó',
    cell: ({ que, detalle }) => (
      <>
        {que}
        <span className="data-table__muted">{detalle}</span>
      </>
    ),
  },
  { header: 'Fecha', cell: (paso) => fecha(paso.fecha) },
  {
    header: 'Comprobante',
    cell: ({ comprobante, que }) => <Comprobante url={comprobante} de={que} />,
  },
]

function pasosDe({ compras, transferencias, venta: vendido, denuncia: hecha }: Expediente): Paso[] {
  const pasos: Paso[] = [
    ...compras.map((c) => ({
      clave: c.uuid,
      que: c.tipo.etiqueta,
      detalle: `Número ${c.numero}`,
      fecha: c.fecha,
      comprobante: c.comprobante,
    })),
    ...transferencias.map((t) => ({
      clave: t.uuid,
      que: `Transferencia: ${t.tipo.etiqueta.toLowerCase()}`,
      detalle: t.comprador ?? '',
      fecha: t.fecha,
      comprobante: t.titulo,
    })),
  ]
  if (vendido !== null) {
    pasos.push({ clave: 'venta', que: 'Venta', detalle: vendido.comprador ?? '', ...vendido })
  }
  if (hecha !== null) {
    pasos.push({ clave: 'denuncia', que: 'Denuncia de venta', detalle: '', ...hecha })
  }
  return pasos.sort((a, b) => a.fecha.localeCompare(b.fecha))
}

interface RecorridoDel08Props {
  expediente: Expediente
  /** `null`: quien mira no puede cargar nada. */
  cargar: ((carga: Carga) => void) | null
}

/** Compra, transferencias, venta y denuncia: cada fecha con su papel. */
export function RecorridoDel08({ expediente, cargar }: RecorridoDel08Props) {
  const provincias = useProvincias()
  const pasos = pasosDe(expediente)
  return (
    <Parte
      titulo="Compra, transferencias y venta"
      acciones={
        cargar === null ? null : (
          <>
            <Button
              onClick={() => {
                cargar(compra())
              }}
            >
              Registrar la factura de compra
            </Button>
            <Button
              onClick={() => {
                cargar(transferencia(expediente, provincias))
              }}
            >
              Registrar una transferencia
            </Button>
            {expediente.venta === null ? (
              <Button
                onClick={() => {
                  cargar(venta())
                }}
              >
                Registrar la venta
              </Button>
            ) : null}
            {expediente.venta !== null && expediente.denuncia === null ? (
              <Button
                onClick={() => {
                  cargar(denuncia())
                }}
              >
                Registrar la denuncia de venta
              </Button>
            ) : null}
          </>
        )
      }
    >
      {pasos.length === 0 ? (
        <p>Todavía no se registró nada.</p>
      ) : (
        <DataTable
          label="Compra, transferencias y venta"
          columns={COLUMNAS}
          rows={pasos}
          rowKey={({ clave }) => clave}
        />
      )}
    </Parte>
  )
}
