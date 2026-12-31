import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { RUTA_MOVIMIENTOS } from '../rutasDeStock'
import {
  claveDelRemito,
  CLAVE_REMITOS,
  descartarRemito,
  despacharRemito,
  type Remito,
} from './remitosApi'
import { useRemitoActualizado } from './useRemitoActualizado'

interface AccionesDeArmadoProps {
  remito: Remito
  onCambiarPiezas: () => void
  onListo: (mensaje: string | null) => void
}

/** Lo que se hace con un remito en preparación: despacharlo (ahí toma su número), cambiarle las piezas o descartarlo. */
export function AccionesDeArmado({ remito, onCambiarPiezas, onListo }: AccionesDeArmadoProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const actualizar = useRemitoActualizado()
  const [pregunta, setPregunta] = useState<'despachar' | 'descartar' | null>(null)
  const cerrar = () => {
    setPregunta(null)
  }
  const despachar = useMutation({
    mutationFn: () => despacharRemito(remito.uuid),
    onSuccess: ({ data, message }) => {
      cerrar()
      actualizar(data)
      onListo(message)
    },
  })
  const descartar = useMutation({
    mutationFn: () => descartarRemito(remito.uuid),
    onSuccess: async ({ message }) => {
      // Primero se sale de la pantalla: el remito ya no existe y no hay que volver a pedirlo.
      await navigate(RUTA_MOVIMIENTOS, { state: { aviso: message } })
      queryClient.removeQueries({ queryKey: claveDelRemito(remito.uuid) })
      void queryClient.invalidateQueries({ queryKey: CLAVE_REMITOS })
    },
  })
  const piezas = remito.lineas.length === 1 ? 'La pieza sale' : 'Las piezas salen'

  return (
    <div className="deposito__acciones">
      <Button
        className="button--primary button--large button--block"
        onClick={() => {
          despachar.reset()
          setPregunta('despachar')
        }}
      >
        Despachar y generar el remito
      </Button>
      <div className="remito__otras-acciones">
        <Button className="button--large" onClick={onCambiarPiezas}>
          Cambiar las piezas
        </Button>
        <Button
          className="button--large"
          onClick={() => {
            descartar.reset()
            setPregunta('descartar')
          }}
        >
          Descartar el remito
        </Button>
      </div>
      {pregunta === 'despachar' ? (
        <ConfirmDialog
          title="Despachar el remito"
          description={`${piezas} de ${remito.origen} hacia ${remito.destino} y el remito toma su número. Después ya no se le cambian las piezas.`}
          confirmLabel="Despachar"
          pending={despachar.isPending}
          error={despachar.error?.message}
          onConfirm={() => {
            despachar.mutate()
          }}
          onClose={cerrar}
        />
      ) : null}
      {pregunta === 'descartar' ? (
        <ConfirmDialog
          title="Descartar el remito"
          description="El remito no salió: las piezas siguen donde estaban y quedan libres para otro remito."
          confirmLabel="Descartar"
          pending={descartar.isPending}
          error={descartar.error?.message}
          onConfirm={() => {
            descartar.mutate()
          }}
          onClose={cerrar}
        />
      ) : null}
    </div>
  )
}
