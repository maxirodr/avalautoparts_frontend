import { useEnvios } from '@/shared/offline/useEnvios'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'

interface CambiadoProps {
  id: string
  titulo: string
  lugar: string
  onOtro: () => void
  /** El sistema no lo aceptó: se elige otro sector para el mismo vehículo. */
  onOtroLugar: () => void
}

/** Dice si el cambio ya está en el sistema, quedó en el celular o el sistema no lo aceptó. */
export function Cambiado({ id, titulo, lugar, onOtro, onOtroLugar }: CambiadoProps) {
  const envio = useEnvios().find((item) => item.id === id)
  const rechazado = envio?.estado === 'requiere_atencion'
  return (
    <div className="recepcion">
      <section className="recepcion__resumen">
        <strong>{titulo}</strong>
        <span>{lugar}</span>
      </section>
      {envio === undefined ? (
        <FormMessage tone="success" message={`Listo. Ahora está en ${lugar}.`} />
      ) : rechazado ? (
        <FormMessage message={envio.error} />
      ) : (
        <FormMessage
          tone="info"
          message="No enviado todavía. Quedó guardado en este celular y se envía solo cuando vuelva la señal."
        />
      )}
      {rechazado ? (
        <Button className="button--primary button--large button--block" onClick={onOtroLugar}>
          Elegir otro lugar
        </Button>
      ) : (
        <Button className="button--primary button--large button--block" onClick={onOtro}>
          Mover otro vehículo
        </Button>
      )}
    </div>
  )
}
