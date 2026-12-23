import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import {
  NOMBRE_DEL_TIPO,
  TIPOS_DE_OBLEA,
  type CuentaDeObleas,
  type ResumenDeObleas,
  type TipoDeOblea,
} from '../api/obleasApi'

type Renglon = CuentaDeObleas & { tipo: TipoDeOblea }

const COLUMNAS: readonly Column<Renglon>[] = [
  { header: 'Tipo', cell: ({ tipo }) => NOMBRE_DEL_TIPO[tipo] },
  { header: 'Compradas', cell: ({ compradas }) => compradas },
  { header: 'Llegaron', cell: ({ llegadas }) => llegadas },
  { header: 'Asignadas', cell: ({ asignadas }) => asignadas },
  { header: 'Dadas de baja', cell: ({ dadas_de_baja }) => dadas_de_baja },
  { header: 'Disponibles', cell: ({ disponibles }) => <strong>{disponibles}</strong> },
]
const numero = new Intl.NumberFormat('es-AR')

/** Los mismos números que cruza el ente, y el nivel de reposición, que se calcula solo. */
export function CuentasDeObleas({ resumen }: { resumen: ResumenDeObleas }) {
  const { reposicion, por_tipo } = resumen
  const total = (que: keyof CuentaDeObleas) =>
    TIPOS_DE_OBLEA.reduce((suma, tipo) => suma + por_tipo[tipo][que], 0)
  const sinLlegar = total('compradas') - total('llegadas')

  return (
    <>
      <dl className="tramite-cuentas">
        <Cuenta titulo="Compradas al ente" numero={total('compradas')}>
          {sinLlegar > 0 ? `${sinLlegar} todavía sin llegar` : 'llegaron todas'}
        </Cuenta>
        <Cuenta titulo="Recibidas" numero={total('llegadas')}>
          lo que efectivamente entró
        </Cuenta>
        <Cuenta titulo="Asignadas a bajas" numero={total('asignadas')}>
          {`más ${total('dadas_de_baja')} dadas de baja`}
        </Cuenta>
        <Cuenta titulo="Saldo disponible" numero={reposicion.disponibles}>
          {`el aviso salta por debajo de ${reposicion.nivel}`}
        </Cuenta>
      </dl>
      {reposicion.reponer ? (
        <section className="tramite-panel tramite-aviso" aria-label="Reponer obleas">
          <p>
            <Chip tone="warning">Reponer</Chip> Quedan {reposicion.disponibles} y conviene tener{' '}
            {reposicion.nivel}: en los últimos {reposicion.meses} meses entraron{' '}
            {numero.format(reposicion.vehiculos_por_mes)} vehículos por mes, con{' '}
            {numero.format(reposicion.piezas_por_vehiculo)} piezas cada uno.
          </p>
        </section>
      ) : null}
      <DataTable
        label="Obleas por tipo"
        columns={COLUMNAS}
        rows={TIPOS_DE_OBLEA.map((tipo) => ({ tipo, ...por_tipo[tipo] }))}
        rowKey={({ tipo }) => tipo}
      />
    </>
  )
}

function Cuenta(props: { titulo: string; numero: number; children: string }) {
  return (
    <div className="tramite-cuenta">
      <dt>{props.titulo}</dt>
      <dd className="tramite-cuenta__numero">{props.numero}</dd>
      <dd className="tramite-cuenta__detalle">{props.children}</dd>
    </div>
  )
}
