import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { levantarComplicado, marcarComplicado, pedirAnulacion } from '../api/excepcionesApi'
import type { FichaDelCaso } from '../api/fichaApi'
import { MotivoDialog, type PedidoConMotivo } from './MotivoDialog'
import { RegistrarMovimientoDialog } from './RegistrarMovimientoDialog'

const ANULAR: PedidoConMotivo = {
  titulo: 'Pedir la anulación del caso',
  descripcion:
    'Tiene que autorizarla otra persona. El caso queda anulado con su motivo y toda su historia; el RP no se vuelve a usar.',
  accion: 'Pedir la anulación',
  mandar: pedirAnulacion,
}
const COMPLICAR: PedidoConMotivo = {
  titulo: 'Marcar como caso complicado',
  descripcion: 'Mientras tenga la marca, el vehículo no se puede desarmar.',
  accion: 'Marcar como caso complicado',
  mandar: marcarComplicado,
}
const LEVANTAR: PedidoConMotivo = {
  titulo: 'Levantar la marca de caso complicado',
  descripcion: 'El vehículo vuelve a su recorrido normal.',
  accion: 'Levantar la marca',
  motivoOpcional: true,
  mandar: levantarComplicado,
}

/** Lo que se puede hacer con el caso, según el permiso de cada uno. */
export function AccionesDelCaso({ caso }: { caso: FichaDelCaso }) {
  const registra = useCan('casos.editar')
  const anula = useCan('casos.anular')
  const complica = useCan('casos.marcar_complicado')
  const levanta = useCan('casos.levantar_complicado')
  const [abierto, setAbierto] = useState<PedidoConMotivo | 'movimiento' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const activo = caso.estado.valor === 'activo'

  const boton = (texto: string, cual: PedidoConMotivo | 'movimiento') => (
    <Button
      onClick={() => {
        setAviso(null)
        setAbierto(cual)
      }}
    >
      {texto}
    </Button>
  )
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    setAviso(mensaje)
  }

  return (
    <>
      <FormMessage tone="success" message={aviso} />
      <div className="screen__actions">
        {activo && registra ? boton('Registrar un movimiento', 'movimiento') : null}
        {!caso.complicado && complica && caso.estado.valor !== 'anulado'
          ? boton('Marcar como caso complicado', COMPLICAR)
          : null}
        {caso.complicado && levanta ? boton('Levantar la marca', LEVANTAR) : null}
        {activo && anula && caso.anulacion === null ? boton('Pedir la anulación', ANULAR) : null}
      </div>
      {abierto === 'movimiento' ? (
        <RegistrarMovimientoDialog caso={caso.uuid} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === null || abierto === 'movimiento' ? null : (
        <MotivoDialog caso={caso.uuid} pedido={abierto} onClose={cerrar} onDone={terminar} />
      )}
    </>
  )
}
