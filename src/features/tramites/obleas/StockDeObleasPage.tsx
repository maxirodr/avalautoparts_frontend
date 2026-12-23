import { useState } from 'react'
import { Link } from 'react-router'
import { useCan, useSessionState } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { PERMISOS_QUE_VEN_LAS_COMPRAS } from '../permisosDeTramites'
import { RUTA_OBLEAS_PARA_PEGAR } from '../rutasDeTramites'
import { CompraDialog } from './CompraDialog'
import { ComprasPanel } from './ComprasPanel'
import { CuentasDeObleas } from './CuentasDeObleas'
import { ObleasPorNumero } from './ObleasPorNumero'
import { useResumenDeObleas } from './useObleas'
import '../components/tramites.css'

/** El stock de obleas (C.2): lo comprado, lo que llegó, lo asignado y el número de cada una. */
export function StockDeObleasPage() {
  const resumen = useResumenDeObleas()
  const lleva = useCan('tramites.obleas')
  const sesion = useSessionState()
  const veLasCompras =
    sesion.status === 'authenticated' &&
    PERMISOS_QUE_VEN_LAS_COMPRAS.some((permiso) => sesion.permissions.has(permiso))
  const [comprando, setComprando] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)
  if (resumen.isPending) return <LoadingState label="Cargando el stock de obleas…" />
  if (resumen.isError) {
    return <QueryProblem error={resumen.error} onRetry={() => void resumen.refetch()} />
  }
  return (
    <Screen
      title="Stock de obleas"
      lead="Se compran al ente y se descuentan al asignarlas a cada baja"
      foot="Una oblea es de una sola pieza para siempre: no se reasigna ni se duplica."
      actions={
        <>
          {lleva ? (
            <Button
              className="button--primary"
              onClick={() => {
                setMensaje(null)
                setComprando(true)
              }}
            >
              Registrar una compra al ente
            </Button>
          ) : null}
          {lleva ? (
            <Link className="button-link" to={RUTA_OBLEAS_PARA_PEGAR}>
              Obleas para pegar
            </Link>
          ) : null}
        </>
      }
    >
      <FormMessage tone="success" message={mensaje} />
      <CuentasDeObleas resumen={resumen.data} />
      <ObleasPorNumero lleva={lleva} onHecho={setMensaje} />
      {veLasCompras ? <ComprasPanel lleva={lleva} onHecho={setMensaje} /> : null}
      {comprando ? (
        <CompraDialog
          onClose={() => {
            setComprando(false)
          }}
          onHecho={(hecho) => {
            setComprando(false)
            setMensaje(hecho)
          }}
        />
      ) : null}
    </Screen>
  )
}
