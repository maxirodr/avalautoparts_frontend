import { Link } from 'react-router'
import { useSessionState } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import type { Tramite } from '../api/tramitesApi'
import { PERMISOS_QUE_VEN_PLANILLAS } from '../permisosDeTramites'
import { PlanillasTabla } from '../planilla/PlanillasTabla'
import { usePlanillas } from '../planilla/usePlanillas'
import { rutaDeLaPlanilla } from '../rutasDeTramites'

/** La planilla del ente en la ficha, lista para imprimir (§6.3), y la entrada para importarla. */
export function PlanillasPanel({ tramite }: { tramite: Tramite }) {
  const sesion = useSessionState()
  const permisos = sesion.status === 'authenticated' ? sesion.permissions : new Set<string>()
  const puedeVer = PERMISOS_QUE_VEN_PLANILLAS.some((permiso) => permisos.has(permiso))
  const planillas = usePlanillas(tramite.uuid, puedeVer)
  if (!puedeVer) return null

  return (
    <section className="tramite-panel" aria-label="Planilla del ente">
      <h2>Planilla del ente</h2>
      <FormMessage message={planillas.error?.message} />
      {planillas.data?.length === 0 ? <p>Todavía no se subió.</p> : null}
      {planillas.data === undefined || planillas.data.length === 0 ? null : (
        <PlanillasTabla planillas={planillas.data} />
      )}
      {permisos.has('tramites.importar') ? (
        <div className="tramite-acciones">
          <Link className="button-link" to={rutaDeLaPlanilla(tramite.uuid)}>
            Importar la planilla del ente
          </Link>
        </div>
      ) : null}
    </section>
  )
}
