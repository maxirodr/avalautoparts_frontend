import { Link, useParams } from 'react-router'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { PERMISOS_DEL_PEDIDO } from '@/features/ordenes/permisosDeOrdenes'
import { rutaDePedido } from '@/features/ordenes/rutasDeOrdenes'
import { Chip } from '@/shared/ui/Chip'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { FichaDePieza } from '../api/stockApi'
import { FotoDeLaPieza } from '../components/FotoDeLaPieza'
import { RegistrarFaltante } from '../faltantes/RegistrarFaltante'
import { HistoriaDeLaPieza } from '../components/HistoriaDeLaPieza'
import {
  CONSERVACION,
  GRUPO,
  HABILITACION,
  nombreDelVehiculo,
  SITUACION,
  sigueEnElVehiculo,
} from '../mostrador/etiquetas'
import { PERMISOS_QUE_VEN_EL_VEHICULO } from '../partido/textos'
import { rutaDeVehiculo } from '../rutasDeStock'
import { useFicha } from '../mostrador/useMostrador'
import './pieza.css'

/** La ficha de la pieza (C.4): una pieza, un vehículo, una historia. */
export function PiezaPage() {
  const { pieza = '' } = useParams()
  const ficha = useFicha(pieza)
  const registra = useCan('stock.registrar_faltante')
  const pideAlPredio = useCanAny(PERMISOS_DEL_PEDIDO)
  const veElVehiculo = useCanAny(PERMISOS_QUE_VEN_EL_VEHICULO)
  if (ficha.isPending) return <LoadingState />
  if (ficha.isError) {
    return <QueryProblem error={ficha.error} onRetry={() => void ficha.refetch()} />
  }
  const { vehiculo } = ficha.data
  return (
    <Screen title={ficha.data.nombre} lead="Ficha de la pieza">
      <div className="ficha">
        <FotoDeLaPieza ficha={ficha.data} />
        <DatosDeLaPieza ficha={ficha.data} />
        {/* Sigue en el vehículo: se le pregunta al buscador o se manda a desarmar. */}
        {pideAlPredio && vehiculo !== null && sigueEnElVehiculo(ficha.data) ? (
          <p>
            <Link
              className="button-link button-link--primary"
              to={rutaDePedido({ caso: vehiculo.uuid, pieza: ficha.data.uuid })}
            >
              Consultar al buscador o pedir el desarme
            </Link>
          </p>
        ) : null}
        {veElVehiculo && vehiculo !== null ? (
          <p>
            <Link className="button-link" to={rutaDeVehiculo(vehiculo.uuid)}>
              Ver todas las piezas de este vehículo
            </Link>
          </p>
        ) : null}
        {registra ? <RegistrarFaltante pieza={ficha.data.uuid} /> : null}
        <HistoriaDeLaPieza historia={ficha.data.historia} />
      </div>
    </Screen>
  )
}

function DatosDeLaPieza({ ficha }: { ficha: FichaDePieza }) {
  const { vehiculo, rp, habilitacion } = ficha
  const conservacion =
    ficha.estado_conservacion === null
      ? 'Se califica al stockearla'
      : CONSERVACION[ficha.estado_conservacion]
  return (
    <section aria-label="Datos de la pieza">
      <ul className="chips">
        <li>
          <Chip>{sigueEnElVehiculo(ficha) ? SITUACION.puesta : SITUACION[ficha.situacion]}</Chip>
        </li>
        {GRUPO[ficha.grupo] === null ? null : (
          <li>
            <Chip tone="muted">{GRUPO[ficha.grupo]}</Chip>
          </li>
        )}
        <li>
          <Chip tone={TONO_DE_HABILITACION[habilitacion]}>{HABILITACION[habilitacion]}</Chip>
        </li>
        {ficha.confirmacion === 'sugerida' ? (
          <li>
            <Chip tone="warning">A confirmar en el vehículo</Chip>
          </li>
        ) : null}
      </ul>
      <dl className="ficha__datos">
        <div>
          <dt>Salió de este vehículo</dt>
          <dd>
            {rp === null ? null : <strong className="ficha__rp">RP {rp}</strong>}
            {vehiculo === null
              ? ' No se sabe de qué vehículo salió'
              : ` ${[nombreDelVehiculo(vehiculo), vehiculo.dominio].filter(Boolean).join(' · ')}`}
          </dd>
        </div>
        <Dato nombre="Oblea" valor={oblea(ficha)} />
        {ficha.codigo_historico === null ? null : (
          <Dato nombre="Código histórico" valor={ficha.codigo_historico} />
        )}
        <Dato nombre="Dónde está ahora" valor={ficha.ubicacion ?? 'Ya no está en el stock'} />
        <Dato nombre="Estado" valor={conservacion} />
        {ficha.observacion === null ? null : (
          <Dato nombre="Observación" valor={ficha.observacion} />
        )}
      </dl>
    </section>
  )
}

const TONO_DE_HABILITACION = {
  no_aplica: 'muted',
  pendiente: 'danger',
  autorizada: 'warning',
  habilitada: 'success',
} as const

function oblea({ oblea: numero, con_documentacion, tiene_documento_propio }: FichaDePieza): string {
  if (numero !== null) return numero
  if (tiene_documento_propio) return 'No lleva: se identifica por su propio documento'
  return con_documentacion ? 'Todavía sin oblea' : 'No lleva: se identifica por el RP'
}

function Dato({ nombre, valor }: { nombre: string; valor: string }) {
  return (
    <div>
      <dt>{nombre}</dt>
      <dd>{valor}</dd>
    </div>
  )
}
