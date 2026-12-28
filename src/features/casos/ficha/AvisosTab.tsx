import { useQuery } from '@tanstack/react-query'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchAvisosDelCaso } from '../api/avisosApi'
import { EnviosTabla } from '../componentes/EnviosTabla'
import { fichaDelCasoKey } from '../useCasos'
import { useCasoAbierto } from './useCasoAbierto'

/** Qué se le avisó al tramitador de este caso, a quién y cuándo. */
export function AvisosTab() {
  const { uuid } = useCasoAbierto()
  const avisos = useQuery({
    queryKey: [...fichaDelCasoKey(uuid), 'avisos'],
    queryFn: async () => (await fetchAvisosDelCaso(uuid)).data,
  })
  if (avisos.isPending) return <LoadingState label="Cargando los avisos…" />
  if (avisos.isError) {
    return <QueryProblem error={avisos.error} onRetry={() => void avisos.refetch()} />
  }
  return avisos.data.length === 0 ? (
    <EmptyState title="Todavía no se le avisó nada al tramitador" />
  ) : (
    <EnviosTabla label="Avisos al tramitador" envios={avisos.data} />
  )
}
