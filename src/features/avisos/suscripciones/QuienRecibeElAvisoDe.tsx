import { useId, useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { ElegirQuienRecibeDialog } from './ElegirQuienRecibeDialog'
import { enPalabras } from './enPalabras'
import { useSuscripcion } from './useSuscripcion'
import './suscripcion.css'

interface QuienRecibeElAvisoDeProps {
  /** El tipo de aviso interno, tal como lo nombra el servidor. */
  tipo: string
  titulo: string
  /** Qué recibe quien quede elegido; va en la ventana de elegir. */
  descripcion: string
  /** Quien solo consulta ve a quién le llega, sin el botón de cambiarlo. */
  puedeElegir: boolean
  onDone: (message: string) => void
}

/** A quién le llega un aviso interno (§5.2 "a quienes ustedes elijan"): personas o roles enteros. */
export function QuienRecibeElAvisoDe(props: QuienRecibeElAvisoDeProps) {
  const { tipo, titulo, descripcion, puedeElegir, onDone } = props
  const suscripcion = useSuscripcion(tipo)
  const [eligiendo, setEligiendo] = useState(false)
  const tituloId = useId()

  if (suscripcion.isPending) return <LoadingState label="Cargando a quién se avisa…" />
  if (suscripcion.isError) {
    return <QueryProblem error={suscripcion.error} onRetry={() => void suscripcion.refetch()} />
  }
  return (
    <section className="suscripcion" aria-labelledby={tituloId}>
      <h2 id={tituloId}>{titulo}</h2>
      <p>{enPalabras(suscripcion.data)}</p>
      {puedeElegir ? (
        <Button
          onClick={() => {
            setEligiendo(true)
          }}
        >
          Cambiar a quién se avisa
        </Button>
      ) : null}
      {eligiendo ? (
        <ElegirQuienRecibeDialog
          tipo={tipo}
          descripcion={descripcion}
          actuales={suscripcion.data}
          onClose={() => {
            setEligiendo(false)
          }}
          onDone={(mensaje) => {
            setEligiendo(false)
            onDone(mensaje)
          }}
        />
      ) : null}
    </section>
  )
}
