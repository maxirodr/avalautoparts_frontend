import { Datos } from '@/features/casos/componentes/Datos'
import { pesos } from '@/shared/format/dinero'
import { fecha } from '@/shared/format/fecha'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import type { CuotaDePatente, Expediente, Tenencia } from '../api/casos08Api'
import type { Carga } from '../componentes/RegistrarDialog'
import {
  cuota,
  multa,
  pagoDeCuota,
  salidaDeTenencia,
  seguro,
  tenencia,
} from '../componentes/cargasDeMantenimiento'
import { Comprobante } from '../componentes/Comprobante'
import { Parte } from '../componentes/Parte'

type Multa = Expediente['multas'][number]

const COLUMNAS_DE_CUOTA: readonly Column<CuotaDePatente>[] = [
  {
    header: 'Cuota',
    cell: ({ periodo, ente }) => (
      <>
        {periodo}
        <span className="data-table__muted">{ente.etiqueta}</span>
      </>
    ),
  },
  { header: 'Importe', cell: ({ importe }) => pesos(importe) },
  { header: 'Vence', cell: ({ vence_el }) => fecha(vence_el) },
  { header: 'A cargo', cell: ({ a_cargo_de }) => a_cargo_de.etiqueta },
  {
    header: 'Pago',
    cell: ({ pagada_el, comprobante, periodo }) =>
      pagada_el === null ? (
        <Chip tone="warning">Sin pagar</Chip>
      ) : (
        <>
          {fecha(pagada_el)} · <Comprobante url={comprobante} de={`la cuota ${periodo}`} />
        </>
      ),
  },
]
const COLUMNAS_DE_MULTA: readonly Column<Multa>[] = [
  { header: 'Fecha', cell: (una) => fecha(una.fecha) },
  { header: 'Importe', cell: ({ importe }) => pesos(importe) },
  { header: 'A cargo', cell: ({ a_cargo_de }) => a_cargo_de.etiqueta },
  {
    header: 'Comprobante',
    cell: (una) => <Comprobante url={una.comprobante} de={`la multa del ${fecha(una.fecha)}`} />,
  },
]

interface MantenimientoProps {
  expediente: Expediente
  cargar: ((carga: Carga) => void) | null
}

/** Mientras el vehículo está a nombre de Aval: la estadía o la flota, las patentes, las multas y quién las paga. */
export function Mantenimiento({ expediente, cargar }: MantenimientoProps) {
  const { tenencias, cuotas, multas, costo_mantenimiento: costo } = expediente
  const abierta = tenencias.find(({ hasta }) => hasta === null)
  const boton = (texto: string, carga: Carga) => (
    <Button
      onClick={() => {
        cargar?.(carga)
      }}
    >
      {texto}
    </Button>
  )
  const conPago: Column<CuotaDePatente> = {
    header: 'Cambios',
    cell: ({ uuid, periodo, pagada }) =>
      pagada ? null : (
        <Button
          aria-label={`Pagar la cuota ${periodo}`}
          onClick={() => {
            cargar?.(pagoDeCuota(uuid, periodo))
          }}
        >
          Pagar
        </Button>
      ),
  }

  return (
    <Parte
      titulo="Patentes, multas, estadía y flota"
      acciones={
        cargar === null ? null : (
          <>
            {boton('Cargar una cuota', cuota())}
            {boton('Registrar una multa', multa())}
            {abierta === undefined
              ? boton('Registrar estadía o flota', tenencia())
              : boton(
                  `Registrar la salida de ${abierta.tipo.etiqueta.toLowerCase()}`,
                  salidaDeTenencia(abierta.uuid, abierta.tipo.etiqueta),
                )}
            {abierta?.tipo.valor === 'flota'
              ? boton('Registrar un pago del seguro', seguro(abierta.uuid))
              : null}
          </>
        )
      }
    >
      <Datos
        items={[
          ['Costo de tenerlo parado, de la empresa', pesos(costo.de_la_empresa)],
          ['Lo que se le cobra al cliente', pesos(costo.del_cliente)],
        ]}
      />
      {tenencias.map((una) => (
        <EstadiaOFlota key={una.uuid} tenencia={una} />
      ))}
      {cuotas.length === 0 ? null : (
        <DataTable
          label="Cuotas de patente"
          columns={cargar === null ? COLUMNAS_DE_CUOTA : [...COLUMNAS_DE_CUOTA, conPago]}
          rows={cuotas}
          rowKey={({ uuid }) => uuid}
        />
      )}
      {multas.length === 0 ? null : (
        <DataTable
          label="Multas"
          columns={COLUMNAS_DE_MULTA}
          rows={multas}
          rowKey={({ uuid }) => uuid}
        />
      )}
    </Parte>
  )
}

function EstadiaOFlota({ tenencia: { tipo, desde, hasta, seguros } }: { tenencia: Tenencia }) {
  return (
    <div>
      <p>
        {tipo.etiqueta} desde el {fecha(desde)}
        {hasta === null ? '' : ` hasta el ${fecha(hasta)}`}
      </p>
      <ul className="casos-lista">
        {seguros.map(({ uuid, poliza, importe, vence_el, comprobante }) => (
          <li key={uuid}>
            Seguro, póliza {poliza}: {pesos(importe)}
            {vence_el === null ? '' : `, vence el ${fecha(vence_el)}`} ·{' '}
            <Comprobante url={comprobante} de={`el seguro ${poliza}`} />
          </li>
        ))}
      </ul>
    </div>
  )
}
