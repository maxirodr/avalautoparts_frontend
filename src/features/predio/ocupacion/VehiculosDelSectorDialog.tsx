import { useQuery } from '@tanstack/react-query'
import { Chip } from '@/shared/ui/Chip'
import { Dialog } from '@/shared/ui/Dialog'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchVehiculosDelSector } from '../api/ocupacionApi'
import { queVehiculoEs, rpDe } from './nombreCorto'
import type { SectorAbierto } from './PredioEnNumeros'

interface VehiculosDelSectorDialogProps {
  sector: SectorAbierto
  onClose: () => void
}

export function VehiculosDelSectorDialog({ sector, onClose }: VehiculosDelSectorDialogProps) {
  const vehiculos = useQuery({
    queryKey: ['predio', 'vehiculos-del-sector', sector.uuid],
    queryFn: async () => (await fetchVehiculosDelSector(sector.uuid)).data,
  })
  return (
    <Dialog title={sector.nombre} closeLabel="Cerrar" onClose={onClose}>
      {vehiculos.isPending ? <LoadingState /> : null}
      {vehiculos.isError ? (
        <QueryProblem error={vehiculos.error} onRetry={() => void vehiculos.refetch()} />
      ) : null}
      {vehiculos.data?.length === 0 ? <p>No hay ningún vehículo en este sector.</p> : null}
      <ul className="ocupacion__lista">
        {vehiculos.data?.map((vehiculo) => (
          <li key={`${vehiculo.uuid}-${vehiculo.parte ?? 'entero'}`}>
            <strong>{rpDe(vehiculo)}</strong>
            {vehiculo.parte === null ? null : (
              <Chip tone="muted">{vehiculo.parte === 'chasis' ? 'Chasis' : 'Cabina'}</Chip>
            )}
            <span>{queVehiculoEs(vehiculo)}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
