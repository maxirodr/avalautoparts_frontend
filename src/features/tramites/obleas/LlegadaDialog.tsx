import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { TextAreaField } from '@/shared/ui/TextAreaField'
import { TextField } from '@/shared/ui/TextField'
import { registrarLlegada, type CompraDeObleas } from '../api/obleasApi'
import { mensajeDeError } from '../components/mensajeDeError'
import { PreguntaDelServidor } from '../components/PreguntaDelServidor'
import { useCambiarYRefrescar } from '../hooks/useTramites'
import { loQueFalta, loQueLlego } from './loQueLlego'

interface LlegadaDialogProps {
  compra: CompraDeObleas
  onClose: () => void
  onHecho: (mensaje: string | null) => void
}

const FORMAS = [
  { enSerie: true, texto: 'Una serie de corrido' },
  { enSerie: false, texto: 'Números sueltos' },
] as const

/** Los números de las que llegaron: la serie de corrido (desde / hasta) o uno por renglón. */
export function LlegadaDialog({ compra, onClose, onHecho }: LlegadaDialogProps) {
  const [enSerie, setEnSerie] = useState(true)
  const [campos, setCampos] = useState({ fecha: '', desde: '', hasta: '', numeros: '' })
  const [falta, setFalta] = useState<string | null>(null)
  const registrar = useCambiarYRefrescar((confirmar: boolean) =>
    registrarLlegada(compra.uuid, {
      ...loQueLlego(enSerie, campos),
      fecha: campos.fecha,
      confirmar,
    }),
  )
  const enviar = (confirmar: boolean) => {
    const problema = loQueFalta(enSerie, campos)
    setFalta(problema)
    if (problema !== null) return
    registrar.mutate(confirmar, {
      onSuccess: ({ message }) => {
        onHecho(message)
      },
    })
  }
  const campo = (nombre: keyof typeof campos) => ({
    value: campos[nombre],
    onChange: (event: { target: { value: string } }) => {
      registrar.reset()
      setCampos({ ...campos, [nombre]: event.target.value })
    },
  })

  return (
    <>
      <Dialog
        title="Llegaron obleas"
        description={`De la compra de ${compra.compradas}, ya llegaron ${compra.llegaron}.`}
        onClose={onClose}
      >
        <TextField label="Qué día llegaron" type="date" {...campo('fecha')} />
        {FORMAS.map((forma) => (
          <label key={forma.texto} className="checkbox-field">
            <input
              type="radio"
              name="forma-de-carga"
              checked={enSerie === forma.enSerie}
              onChange={() => {
                setEnSerie(forma.enSerie)
              }}
            />
            {forma.texto}
          </label>
        ))}
        {enSerie ? (
          <>
            <TextField label="Desde" autoComplete="off" maxLength={40} {...campo('desde')} />
            <TextField label="Hasta" autoComplete="off" maxLength={40} {...campo('hasta')} />
          </>
        ) : (
          <TextAreaField
            label="Números"
            hint="Uno por renglón, o separados por comas."
            {...campo('numeros')}
          />
        )}
        <FormMessage message={falta ?? mensajeDeError(registrar.error)} />
        <div className="dialog__actions">
          <Button
            className="button--primary"
            disabled={registrar.isPending}
            onClick={() => {
              enviar(false)
            }}
          >
            {registrar.isPending ? 'Guardando…' : 'Cargar las obleas'}
          </Button>
        </div>
      </Dialog>
      <PreguntaDelServidor
        error={registrar.error}
        pending={registrar.isPending}
        onClose={registrar.reset}
        onConfirm={() => {
          enviar(true)
        }}
      />
    </>
  )
}
