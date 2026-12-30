import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { obleaCorregida, obleaPerdida, type PiezaDeDeposito } from './depositoApi'
import { MotivoDialog } from './MotivoDialog'
import { CLAVE_DEPOSITO } from './useRecibir'

type Politica = 'perdida' | 'correccion'

interface PoliticasDeLaObleaProps {
  pieza: PiezaDeDeposito
  onListo: (mensaje: string | null) => void
}

/** Lo que se puede hacer si la oblea se perdió o se pegó en otra pieza: nunca pasarla a otra. */
export function PoliticasDeLaOblea({ pieza, onListo }: PoliticasDeLaObleaProps) {
  const queryClient = useQueryClient()
  const [abierta, setAbierta] = useState<Politica | null>(null)
  const { oblea } = pieza
  if (oblea === null || oblea.perdida) return null
  const cerrar = () => {
    setAbierta(null)
  }
  const listo = (mensaje: string | null) => {
    cerrar()
    onListo(mensaje)
    void queryClient.invalidateQueries({ queryKey: CLAVE_DEPOSITO })
  }
  return (
    <div className="etiquetar__politicas">
      <Button
        className="button--large button--block"
        onClick={() => {
          setAbierta('perdida')
        }}
      >
        La oblea se perdió
      </Button>
      {oblea.pegada ? (
        <Button
          className="button--large button--block"
          onClick={() => {
            setAbierta('correccion')
          }}
        >
          La oblea estaba en otra pieza
        </Button>
      ) : null}
      {abierta === 'perdida' ? (
        <MotivoDialog
          title="La oblea se perdió"
          label="Qué pasó"
          description="La pieza queda solo para venta directa y lo perdido queda registrado."
          enviar={(motivo) => obleaPerdida(pieza.uuid, motivo)}
          onListo={listo}
          onClose={cerrar}
        />
      ) : null}
      {abierta === 'correccion' ? (
        <MotivoDialog
          title="La oblea estaba en otra pieza"
          label="Cómo se corrigió"
          description="Queda anotado en la historia de la pieza. La oblea nunca pasa a otra pieza."
          enviar={(motivo) => obleaCorregida(pieza.uuid, motivo)}
          onListo={listo}
          onClose={cerrar}
        />
      ) : null}
    </div>
  )
}
