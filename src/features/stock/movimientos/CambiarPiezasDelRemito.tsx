import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { mensajeGeneral } from '@/shared/forms/mensajeGeneral'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { ElegirPiezas, type Elegidas } from './ElegirPiezas'
import { comoPieza } from './remito'
import { cambiarPiezasDelRemito, type Remito } from './remitosApi'
import { useRemitoActualizado } from './useRemitoActualizado'

interface CambiarPiezasDelRemitoProps {
  remito: Remito
  onListo: (mensaje: string | null) => void
  onCancelar: () => void
}

/** Sumar o sacar piezas mientras el remito está en preparación: se manda la lista entera. */
export function CambiarPiezasDelRemito(props: CambiarPiezasDelRemitoProps) {
  const { remito, onListo, onCancelar } = props
  const actualizar = useRemitoActualizado()
  const [elegidas, setElegidas] = useState<Elegidas>(
    () => new Map(remito.lineas.map((linea) => [linea.pieza_uuid, comoPieza(linea)])),
  )
  const [falta, setFalta] = useState<string | undefined>()
  const guardar = useMutation({
    mutationFn: () => cambiarPiezasDelRemito(remito.uuid, [...elegidas.keys()]),
    onSuccess: ({ data, message }) => {
      actualizar(data)
      onListo(message)
    },
  })

  return (
    <>
      {remito.origen_uuid === null ? (
        <FormMessage
          tone="info"
          message={`${remito.origen} ya no está en uso: se pueden sacar piezas, no sumar.`}
        />
      ) : null}
      <ElegirPiezas origen={remito.origen_uuid} elegidas={elegidas} onCambiar={setElegidas} />
      <div className="deposito__acciones">
        <p className="deposito__cuenta" role="status">
          {elegidas.size === 1 ? '1 pieza marcada' : `${String(elegidas.size)} piezas marcadas`}
        </p>
        <FormMessage message={falta ?? mensajeGeneral(guardar.error)} />
        <Button
          className="button--primary button--large button--block"
          disabled={guardar.isPending}
          onClick={() => {
            setFalta(elegidas.size === 0 ? 'Marcá al menos una pieza.' : undefined)
            if (elegidas.size > 0) guardar.mutate()
          }}
        >
          {guardar.isPending ? 'Guardando…' : 'Guardar las piezas'}
        </Button>
        <Button className="button--large" onClick={onCancelar}>
          Dejar el remito como estaba
        </Button>
      </div>
    </>
  )
}
