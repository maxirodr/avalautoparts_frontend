import { useState } from 'react'
import { useParams } from 'react-router'
import { cuando } from '@/shared/format/cuando'
import { pesos } from '@/shared/format/dinero'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { ImprimirButton } from '@/shared/print/ImprimirButton'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { moverBatea, type Batea, type Paso } from '../api/trasladosApi'
import { Datos } from '../componentes/Datos'
import { vehiculoEnUnRenglon } from '../componentes/nombreDelVehiculo'
import { ContenidoDelRemito } from '../impresiones/ContenidoDelRemito'
import { CorregirBateaDialog } from './CorregirBateaDialog'
import { EstadoDeLaBatea } from './EstadoDeLaBatea'
import { PasoDialog } from './PasoDialog'
import { useEmiteTraslados, useMueveVehiculos } from './permisosDeTraslados'
import { useBatea, useNombreDelLugar } from './useTraslados'
import '../casos.css'

type Unidad = Batea['unidades'][number]

const COLUMNAS: readonly Column<Unidad>[] = [
  { header: 'RP', cell: ({ rp }) => <span className="casos-rp">{rp ?? 'Sin RP'}</span> },
  { header: 'Vehículo', cell: (unidad) => vehiculoEnUnRenglon(unidad) },
  { header: 'Motor', cell: ({ numero_motor }) => numero_motor ?? 'Sin cargar' },
  { header: 'Chasis', cell: ({ numero_chasis }) => numero_chasis ?? 'Sin cargar' },
  { header: 'Orden', cell: ({ numero_orden }) => numero_orden },
]
const COLUMNA_COSTO: Column<Unidad> = {
  header: 'Costo',
  cell: ({ costo }) => (costo === null || costo === undefined ? '—' : pesos(costo)),
}

/** La batea: lo que va en el remito del talonario y lo que hace falta para el COT. */
export function BateaPage() {
  const { uuid = '' } = useParams()
  const batea = useBatea(uuid)
  const nombre = useNombreDelLugar()
  const mueve = useMueveVehiculos()
  const emite = useEmiteTraslados()
  const [abierto, setAbierto] = useState<Paso | 'corregir' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  if (batea.isPending) return <LoadingState label="Cargando la batea…" />
  if (batea.isError) {
    return <QueryProblem error={batea.error} onRetry={() => void batea.refetch()} />
  }
  const { data } = batea
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    setAviso(mensaje)
  }
  const boton = (texto: string, que: Paso | 'corregir') => (
    <Button
      onClick={() => {
        setAviso(null)
        setAbierto(que)
      }}
    >
      {texto}
    </Button>
  )
  const conCosto = data.costo_total !== undefined

  return (
    <Screen
      title={`Batea ${data.numero}`}
      lead={`${nombre(data.origen)} → ${nombre(data.destino)}`}
      actions={
        data.estado === 'cancelada' ? null : (
          <>
            <ImprimirButton
              label="Imprimir el contenido del remito"
              hoja={<ContenidoDelRemito batea={data} nombreDelLugar={nombre} />}
            />
            {mueve && data.estado === 'armada' ? boton('Registrar la salida', 'salida') : null}
            {mueve && data.estado === 'en_viaje' ? boton('Registrar la llegada', 'llegada') : null}
            {emite ? boton('Corregir', 'corregir') : null}
            {emite && data.estado === 'armada' ? boton('Cancelar la batea', 'cancelar') : null}
          </>
        )
      }
    >
      <FormMessage tone="success" message={aviso} />
      <EstadoDeLaBatea estado={data.estado} />
      <Datos
        items={[
          ['Transporte', data.transporte.razon_social],
          ['CUIT del transporte', data.transporte.cuit],
          ['Chofer', data.chofer],
          ['Salió', data.salida_at === null ? 'Todavía no' : cuando(data.salida_at)],
          ['Llegó', data.llegada_at === null ? 'Todavía no' : cuando(data.llegada_at)],
          ['Remito del talonario', data.remito_talonario],
          ['COT', data.cot],
          ...(conCosto
            ? [
                [
                  'Costo del viaje',
                  data.costo_total == null ? null : pesos(data.costo_total),
                ] as const,
              ]
            : []),
          ['Comentario', data.comentario],
        ]}
      />
      <DataTable
        label="Vehículos de la batea"
        columns={conCosto ? [...COLUMNAS, COLUMNA_COSTO] : COLUMNAS}
        rows={data.unidades}
        rowKey={({ uuid: caso }) => caso}
      />
      {abierto === 'corregir' ? (
        <CorregirBateaDialog batea={data} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === null || abierto === 'corregir' ? null : (
        <PasoDialog
          paso={abierto}
          que={`la batea ${data.numero}`}
          mover={(paso, fecha) => moverBatea(data.uuid, paso, fecha)}
          onClose={cerrar}
          onDone={terminar}
        />
      )}
    </Screen>
  )
}
