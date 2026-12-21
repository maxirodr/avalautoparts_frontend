import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { TextField } from '@/shared/ui/TextField'

interface CambiarPedidasProps {
  cuantas: number
  pending: boolean
  onCambiar: (pedida: boolean, desde: string | null) => void
}

/** Lo marcado en la tabla se empieza o se deja de pedir, hoy o desde una fecha. */
export function CambiarPedidas({ cuantas, pending, onCambiar }: CambiarPedidasProps) {
  const [desde, setDesde] = useState('')
  const cambiar = (pedida: boolean) => () => {
    onCambiar(pedida, desde === '' ? null : desde)
  }
  return (
    <section className="tramite-panel" aria-label="Cambiar las marcadas">
      <p>
        {cuantas === 0
          ? 'Marcá en la lista las piezas que querés cambiar.'
          : `Marcadas: ${cuantas}`}
      </p>
      <TextField
        label="Desde qué día"
        hint="Vacío: desde hoy."
        type="date"
        value={desde}
        onChange={(event) => {
          setDesde(event.target.value)
        }}
      />
      <div className="tramite-acciones">
        <Button
          className="button--primary"
          disabled={cuantas === 0 || pending}
          onClick={cambiar(true)}
        >
          Empezar a pedirlas
        </Button>
        <Button disabled={cuantas === 0 || pending} onClick={cambiar(false)}>
          Dejar de pedirlas
        </Button>
      </div>
    </section>
  )
}
