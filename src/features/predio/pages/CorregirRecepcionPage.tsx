import { useState } from 'react'
import { useParams } from 'react-router'
import { useEnvios } from '@/shared/offline/useEnvios'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { RecepcionEnPasos } from '../components/RecepcionEnPasos'
import { cargaSchema, type CargaDeRecepcion } from '../recepcion/cargaDeRecepcion'

/** Una recepción que el sistema rechazó (se llenó el sector): se corrige y vuelve a salir. */
export function CorregirRecepcionPage() {
  const { envio: id } = useParams()
  const envio = useEnvios().find((item) => item.id === id)
  const [abierta, setAbierta] = useState<{ carga: CargaDeRecepcion; motivo: string | null } | null>(
    null,
  )
  // Se queda con lo que abrió: al reenviarla sale de la cola y la pantalla tiene que contarlo.
  if (abierta === null && envio !== undefined) {
    const leida = cargaSchema.safeParse(envio.carga)
    if (leida.success) setAbierta({ carga: leida.data, motivo: envio.error })
  }
  if (abierta === null) {
    return (
      <EmptyState title="Esa carga ya no está pendiente" description="Se envió o se descartó." />
    )
  }
  return <RecepcionEnPasos aCorregir={abierta.carga} motivo={abierta.motivo} />
}
