import { useQuery } from '@tanstack/react-query'
import { Dialog } from '@/shared/ui/Dialog'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import {
  claveDelDetalle,
  fetchDetalle,
  type Compactacion,
  type DesdeDonde,
  type ParteACompactar,
} from './compactacionApi'
import { FormularioDeCompactar } from './FormularioDeCompactar'

export interface CompactarDialogProps {
  /** El vehículo (su caso). */
  caso: string
  desde: DesdeDonde
  /** La parte del vehículo partido sobre la que se está parado, si ya se sabe. */
  parte?: ParteACompactar | null
  onListo: (compactacion: Compactacion, mensaje: string | null) => void
  onClose: () => void
}

/**
 * «¿Está seguro?»: compactar no tiene vuelta atrás. Antes de confirmar muestra lo que el servidor controla
 * de ese vehículo; si se puede o no, y si hay que esperar a un superior, lo decide el servidor.
 */
export function CompactarDialog({ caso, desde, parte, onListo, onClose }: CompactarDialogProps) {
  const detalle = useQuery({
    queryKey: claveDelDetalle(caso),
    queryFn: async () => (await fetchDetalle(caso)).data,
  })
  return (
    <Dialog
      title="¿Está seguro de compactarlo?"
      description="Compactar no tiene vuelta atrás. Queda registrado quién lo decidió y cuándo."
      onClose={onClose}
    >
      {detalle.isPending ? <LoadingState label="Cargando el vehículo…" /> : null}
      {detalle.isError ? (
        <QueryProblem error={detalle.error} onRetry={() => void detalle.refetch()} />
      ) : null}
      {detalle.data === undefined ? null : (
        <FormularioDeCompactar
          caso={caso}
          desde={desde}
          unidades={detalle.data.a_compactar}
          parte={parte ?? null}
          onListo={onListo}
        />
      )}
    </Dialog>
  )
}
