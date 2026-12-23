import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import type { Pieza } from '../api/comunes'
import { elegirPieza, type Planilla, type Renglon } from '../api/planillasApi'
import { fetchPiezasPosibles } from '../api/tramitesApi'
import { TRAMITES_KEY } from '../hooks/useTramites'
import { useCambiarPlanilla } from './usePlanillas'

interface ElegirPiezaDialogProps {
  planilla: Planilla
  renglon: Renglon
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

const opcion = (group: string) => (pieza: Pieza) => ({
  value: pieza.pieza_uuid,
  label: [pieza.codigo, pieza.descripcion].filter(Boolean).join(' · '),
  group,
})

/** A qué pieza del catálogo se refiere un renglón. Lo decide una persona; se puede recordar. */
export function ElegirPiezaDialog(props: ElegirPiezaDialogProps) {
  const { planilla, renglon, onClose, onHecho } = props
  const [pieza, setPieza] = useState(renglon.pieza?.pieza_uuid ?? '')
  const [recordar, setRecordar] = useState(false)
  const posibles = useQuery({
    queryKey: [...TRAMITES_KEY, 'piezas-posibles', planilla.tramite_uuid],
    queryFn: async () => (await fetchPiezasPosibles(planilla.tramite_uuid)).data,
  })
  const guardar = useCambiarPlanilla(() =>
    elegirPieza(planilla.uuid, { fila: renglon.fila, pieza_uuid: pieza, recordar }),
  )
  const sugeridas = [...(renglon.pieza === null ? [] : [renglon.pieza]), ...renglon.sugerencias]
  const yaListadas = new Set(sugeridas.map(({ pieza_uuid }) => pieza_uuid))
  const resto = (posibles.data ?? []).filter(({ pieza_uuid }) => !yaListadas.has(pieza_uuid))

  return (
    <Dialog
      title="Qué pieza es"
      description={`La planilla dice «${renglon.descripcion}»${renglon.numero === null ? '' : `, con la oblea ${renglon.numero}`}.`}
      onClose={onClose}
    >
      <SelectField
        label="Pieza del catálogo"
        placeholder={posibles.isPending ? 'Cargando las piezas…' : 'Elegí la pieza'}
        options={[
          ...sugeridas.map(opcion('Puede ser')),
          ...resto.map(opcion('Las que lleva este vehículo')),
        ]}
        value={pieza}
        error={posibles.error?.message}
        onChange={(event) => {
          setPieza(event.target.value)
        }}
      />
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={recordar}
          onChange={(event) => {
            setRecordar(event.target.checked)
          }}
        />
        Recordarlo para las próximas planillas
      </label>
      <FormMessage message={guardar.error?.message} />
      <div className="dialog__actions">
        <Button
          className="button--primary"
          disabled={pieza === '' || guardar.isPending}
          onClick={() => {
            guardar.mutate(undefined, {
              onSuccess: ({ message }) => {
                onHecho(message)
              },
            })
          }}
        >
          Guardar
        </Button>
      </div>
    </Dialog>
  )
}
