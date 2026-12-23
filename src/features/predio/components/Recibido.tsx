import { Link } from 'react-router'
import { RUTA_SIN_ENVIAR } from '@/features/envios/rutasDeEnvios'
import { useEnvios } from '@/shared/offline/useEnvios'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { nombreDeLaCarga, type CargaDeRecepcion } from '../recepcion/cargaDeRecepcion'

interface RecibidoProps {
  carga: CargaDeRecepcion
  /** `null` cuando se vino a corregir una sola: se vuelve a la lista de pendientes. */
  onOtro: (() => void) | null
}

/** El cierre dice la verdad: recibido en el sistema, o guardado en el celular y sin enviar. */
export function Recibido({ carga, onOtro }: RecibidoProps) {
  const envio = useEnvios().find(({ id }) => id === carga.uuid)
  return (
    <div className="recepcion">
      <section className="recepcion__resumen">
        <strong>{nombreDeLaCarga(carga)}</strong>
        <span>{carga.sector?.nombre}</span>
      </section>
      {envio === undefined ? (
        <FormMessage tone="success" message={mensajeDeRecibido(carga)} />
      ) : envio.estado === 'requiere_atencion' ? (
        <FormMessage message={envio.error} />
      ) : (
        <FormMessage
          tone="info"
          message="No enviado todavía. Quedó guardado en este celular y se envía solo cuando vuelva la señal."
        />
      )}
      {onOtro === null || envio?.estado === 'requiere_atencion' ? (
        <Link className="button-link" to={RUTA_SIN_ENVIAR}>
          Ver lo que falta enviar
        </Link>
      ) : null}
      {onOtro === null ? null : (
        <Button className="button--primary button--large button--block" onClick={onOtro}>
          Recibir otro vehículo
        </Button>
      )}
    </div>
  )
}

function mensajeDeRecibido({ vehiculo }: CargaDeRecepcion): string {
  if (vehiculo === null) return 'Registrado. Le avisamos a administración para que lo complete.'
  return vehiculo.tipo_caso === 'formulario_08'
    ? 'Recibido.'
    : 'Recibido. El mostrador ya ve sus piezas y dónde está.'
}
