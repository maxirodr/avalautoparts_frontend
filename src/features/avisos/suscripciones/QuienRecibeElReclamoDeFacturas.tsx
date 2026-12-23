import { useState } from 'react'
import { useCan, useCanAny } from '@/app/permissions/PermissionsContext'
import { FormMessage } from '@/shared/ui/FormMessage'
import { QuienRecibeElAvisoDe } from './QuienRecibeElAvisoDe'

/**
 * A quién se le avisa el reclamo de facturas de compra que faltan (H-ADM-25): lo elige quien maneja
 * los pagos; quien consulta los avisos lo ve. A quién se le reclama es de cada compañía (Casos).
 */
export function QuienRecibeElReclamoDeFacturas() {
  const ve = useCanAny(['casos.pagos', 'avisos.consultar'])
  const elige = useCan('casos.pagos')
  const [mensaje, setMensaje] = useState<string | null>(null)

  if (!ve) return null
  return (
    <>
      <FormMessage tone="success" message={mensaje} />
      <QuienRecibeElAvisoDe
        tipo="factura_faltante"
        titulo="A quién se le avisa el reclamo de facturas de compra"
        descripcion="Les llega un aviso cada vez que el sistema reclama las facturas de compra que faltan."
        puedeElegir={elige}
        onDone={setMensaje}
      />
    </>
  )
}
