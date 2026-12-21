import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { CampoConDictado } from '@/shared/voz/CampoConDictado'
import { nombreDeLaCarga } from '../recepcion/cargaDeRecepcion'
import { FotosDeLaRecepcion } from './FotosDeLaRecepcion'
import type { PasoProps } from './PasoVehiculo'

const LARGO_COMENTARIO = 2000

interface PasoCierreProps extends PasoProps {
  pendiente: boolean
  error: string | undefined
  onConfirmar: () => void
}

/** Paso 2: las fotos, el comentario y dar por recibido. */
export function PasoCierre({ carga, cambiar, pendiente, error, onConfirmar }: PasoCierreProps) {
  const { vehiculo, sector } = carga
  return (
    <>
      <section className="recepcion__resumen" aria-label="Recepción en curso">
        <strong>{nombreDeLaCarga(carga)}</strong>
        <span>{sector?.nombre}</span>
        {vehiculo === null ? (
          <Chip tone="warning">Por identificar</Chip>
        ) : (
          <Chip tone={vehiculo.apto ? 'info' : 'danger'}>{vehiculo.apto ? 'Apto' : 'No apto'}</Chip>
        )}
      </section>
      <FotosDeLaRecepcion recepcion={carga.uuid} nombre={nombreDeLaCarga(carga)} />
      <CampoConDictado
        label="Comentario del receptor"
        maxLength={LARGO_COMENTARIO}
        value={carga.comentario}
        onChange={(comentario) => {
          cambiar({ comentario })
        }}
      />
      <FormMessage message={error} />
      <Button
        className="button--primary button--large button--block"
        disabled={pendiente}
        onClick={onConfirmar}
      >
        Dar por recibido
      </Button>
      <Button
        className="button--large button--block"
        onClick={() => {
          cambiar({ paso: 1 })
        }}
      >
        Volver al paso 1
      </Button>
    </>
  )
}
