import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchPiezasPosibles } from '../api/tramitesApi'
import { rpDe } from '../components/textosDelTramite'
import { TRAMITES_KEY, useTramite } from '../hooks/useTramites'
import { rutaDelTramite } from '../rutasDeTramites'
import { ListaForm } from './ListaForm'
import '../components/tramites.css'

/** Qué piezas se declaran recuperables (§6.3): solo se proponen las que se piden y le corresponden. */
export function ArmarListaPage() {
  const { uuid = '' } = useParams()
  const tramite = useTramite(uuid)
  const posibles = useQuery({
    queryKey: [...TRAMITES_KEY, 'piezas-posibles', uuid],
    queryFn: async () => (await fetchPiezasPosibles(uuid)).data,
  })
  const error = tramite.error ?? posibles.error
  if (error !== null) {
    const reintentar = tramite.isError ? tramite.refetch : posibles.refetch
    return <QueryProblem error={error} onRetry={() => void reintentar()} />
  }
  if (tramite.data === undefined || posibles.data === undefined) {
    return <LoadingState label="Cargando las piezas…" />
  }
  return (
    <Screen
      title={`Piezas recuperables · ${rpDe(tramite.data.caso?.rp)}`}
      lead="Marcá primero las que llevan asterisco: necesitan el informe del ingeniero"
      actions={
        <Link className="button-link" to={rutaDelTramite(uuid)}>
          Volver al trámite
        </Link>
      }
    >
      <ListaForm tramite={tramite.data} posibles={posibles.data} />
    </Screen>
  )
}
