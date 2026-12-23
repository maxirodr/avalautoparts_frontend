import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { SelectField } from '@/shared/ui/SelectField'
import { circuitoSchema, OPCIONES_DE_CIRCUITO, type Circuito } from '../api/comunes'

interface ElegirCircuitoDialogProps {
  title: string
  inicial: Circuito | ''
  pending: boolean
  error: string | undefined
  onElegir: (circuito: Circuito) => void
  onClose: () => void
}

/** Papel o digital: se elige caso por caso, según cómo responde el ente. */
export function ElegirCircuitoDialog(props: ElegirCircuitoDialogProps) {
  const [elegido, setElegido] = useState<string>(props.inicial)
  const circuito = circuitoSchema.safeParse(elegido)
  return (
    <Dialog title={props.title} onClose={props.onClose}>
      <SelectField
        label="Con qué trámite se da de baja"
        placeholder="Elegí uno"
        options={OPCIONES_DE_CIRCUITO}
        value={elegido}
        onChange={(event) => {
          setElegido(event.target.value)
        }}
      />
      <FormMessage message={props.error} />
      <div className="dialog__actions">
        <Button
          className="button--primary"
          disabled={props.pending || !circuito.success}
          onClick={() => {
            if (circuito.success) props.onElegir(circuito.data)
          }}
        >
          Guardar
        </Button>
      </div>
    </Dialog>
  )
}
