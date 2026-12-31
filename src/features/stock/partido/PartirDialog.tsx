import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { CheckboxGroup } from '@/shared/ui/CheckboxGroup'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { partirVehiculo, type VehiculoPartido } from './partidoApi'

interface PartirDialogProps {
  caso: string
  vehiculo: VehiculoPartido
  onPartido: (partido: VehiculoPartido, mensaje: string | null) => void
  onClose: () => void
}

/** Partir el vehículo (§6.4): se marcan las piezas puestas que quedan en la cabina; el resto queda en el chasis. */
export function PartirDialog({ caso, vehiculo, onPartido, onClose }: PartirDialogProps) {
  const [deCabina, setDeCabina] = useState<string[]>([])
  const puestas = vehiculo.grupos.sueltas.filter(({ situacion }) => situacion === 'puesta')
  const partir = useMutation({
    mutationFn: () => partirVehiculo(caso, vehiculo.lleva_cabina ? deCabina : []),
    onSuccess: ({ data, message }) => {
      onPartido(data, message)
    },
  })
  return (
    <Dialog
      title="Partir el vehículo"
      description={
        vehiculo.lleva_cabina
          ? 'Queda en dos partes, chasis y cabina. Las dos conservan el RP y cada una se ubica aparte.'
          : 'Este tipo de vehículo no separa la cabina: queda el chasis, con su RP, y se ubica aparte.'
      }
      onClose={onClose}
    >
      {vehiculo.lleva_cabina && puestas.length > 0 ? (
        <CheckboxGroup
          legend="Piezas que quedan en la cabina"
          hint="Las que no marques quedan en el chasis. Después se puede cambiar una por una."
          options={puestas.map(({ uuid, nombre }) => ({ value: uuid, label: nombre }))}
          value={deCabina}
          onChange={setDeCabina}
          disabled={partir.isPending}
        />
      ) : null}
      {puestas.length === 0 ? <p>El vehículo ya no tiene piezas puestas.</p> : null}
      <FormMessage message={partir.error?.message} />
      <div className="dialog__actions">
        <Button
          className="button--primary"
          disabled={partir.isPending}
          onClick={() => {
            partir.mutate()
          }}
        >
          {partir.isPending ? 'Partiendo…' : 'Partir el vehículo'}
        </Button>
      </div>
    </Dialog>
  )
}
