import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import type { Tramite } from '../api/tramitesApi'
import { NOMBRE_DEL_CIRCUITO } from '../api/comunes'
import { Semaforo } from '../components/Semaforo'
import { nombreDelVehiculo, rpDe } from '../components/textosDelTramite'
import { useTramite } from '../hooks/useTramites'
import { RUTA_TRAMITES } from '../rutasDeTramites'
import { DatosDelTramite } from './DatosDelTramite'
import { HistoriaDelTramite } from './HistoriaDelTramite'
import { IngenieroPanel } from './IngenieroPanel'
import { ListaDePiezasPanel } from './ListaDePiezasPanel'
import { PapelesPanel } from './PapelesPanel'
import { PasosDelTramite } from './PasosDelTramite'
import { PlanillasPanel } from './PlanillasPanel'
import { ReiterativoPanel } from './ReiterativoPanel'
import '../components/tramites.css'

/** La baja de un vehículo ante el ente (§6.3): en qué paso está, qué le falta y qué se hace ahora. */
export function TramitePage() {
  const { uuid = '' } = useParams()
  const tramite = useTramite(uuid)
  if (tramite.isPending) return <LoadingState label="Cargando el trámite…" />
  if (tramite.isError) {
    return <QueryProblem error={tramite.error} onRetry={() => void tramite.refetch()} />
  }
  return <FichaDelTramite tramite={tramite.data} />
}

function FichaDelTramite({ tramite }: { tramite: Tramite }) {
  const [mensaje, setMensaje] = useState<string | null>(null)
  const { caso } = tramite
  return (
    <Screen
      title={`Baja · ${rpDe(caso?.rp)}`}
      lead={[nombreDelVehiculo(caso), caso?.dominio, NOMBRE_DEL_CIRCUITO[tramite.circuito]]
        .filter(Boolean)
        .join(' · ')}
      actions={
        <>
          <Semaforo color={tramite.semaforo} etiqueta={tramite.semaforo_etiqueta} />
          <Link className="button-link" to={RUTA_TRAMITES}>
            Volver a la bandeja
          </Link>
        </>
      }
    >
      <FormMessage tone="success" message={mensaje} />
      <PasosDelTramite tramite={tramite} onHecho={setMensaje} />
      <DatosDelTramite tramite={tramite} onHecho={setMensaje} />
      {tramite.circuito === 'fisica_04d' ? (
        <ReiterativoPanel tramite={tramite} onHecho={setMensaje} />
      ) : null}
      <PlanillasPanel tramite={tramite} />
      <ListaDePiezasPanel tramite={tramite} />
      {tramite.ingeniero.hace_falta ? (
        <IngenieroPanel tramite={tramite} onHecho={setMensaje} />
      ) : null}
      <PapelesPanel tramite={tramite} onHecho={setMensaje} />
      <HistoriaDelTramite historia={tramite.historia} />
    </Screen>
  )
}
