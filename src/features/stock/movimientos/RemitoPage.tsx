import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { ImprimirButton } from '@/shared/print/ImprimirButton'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_MOVIMIENTOS } from '../rutasDeStock'
import { AccionesDeArmado } from './AccionesDeArmado'
import { CambiarPiezasDelRemito } from './CambiarPiezasDelRemito'
import { HojaDelRemito } from './HojaDelRemito'
import { PiezasDelRemito, ResumenDelRemito } from './PiezasDelRemito'
import { RecibirRemito } from './RecibirRemito'
import { ESTADO_DE_REMITO, tituloDelRemito } from './remito'
import { claveDelRemito, fetchRemito } from './remitosApi'
import '../deposito/deposito.css'
import './movimientos.css'

/**
 * Un remito interno (C.4): en preparación se le cambian las piezas, se despacha o se descarta; ya despachado se
 * imprime y, en destino, se confirma pieza por pieza. Cada quien ve lo que su permiso le deja hacer.
 */
export function RemitoPage() {
  const { remito: uuid = '' } = useParams()
  const mueve = useCan('stock.mover')
  const recibe = useCan('stock.recibir_movimiento')
  const [aviso, setAviso] = useState<string | null>(null)
  const [cambiando, setCambiando] = useState(false)
  const consulta = useQuery({
    queryKey: claveDelRemito(uuid),
    queryFn: async () => (await fetchRemito(uuid)).data,
  })
  if (consulta.isPending) return <LoadingState />
  if (consulta.isError) {
    return <QueryProblem error={consulta.error} onRetry={() => void consulta.refetch()} />
  }
  const remito = consulta.data
  const arma = mueve && remito.estado === 'armado'
  const confirma = recibe && remito.estado === 'despachado'

  return (
    <Screen
      title={tituloDelRemito(remito)}
      lead={ESTADO_DE_REMITO[remito.estado].lead}
      actions={
        <>
          <Link className="button-link" to={RUTA_MOVIMIENTOS}>
            Volver a los remitos
          </Link>
          {remito.numero === null ? null : (
            <ImprimirButton label="Imprimir el remito" hoja={<HojaDelRemito remito={remito} />} />
          )}
        </>
      }
    >
      <FormMessage tone="success" message={aviso} />
      <ResumenDelRemito remito={remito} />
      {arma && cambiando ? (
        <CambiarPiezasDelRemito
          remito={remito}
          onListo={(mensaje) => {
            setAviso(mensaje)
            setCambiando(false)
          }}
          onCancelar={() => {
            setCambiando(false)
          }}
        />
      ) : null}
      {confirma ? <RecibirRemito remito={remito} onListo={setAviso} /> : null}
      {confirma || (arma && cambiando) ? null : <PiezasDelRemito remito={remito} />}
      {arma && !cambiando ? (
        <AccionesDeArmado
          remito={remito}
          onListo={setAviso}
          onCambiarPiezas={() => {
            setAviso(null)
            setCambiando(true)
          }}
        />
      ) : null}
    </Screen>
  )
}
