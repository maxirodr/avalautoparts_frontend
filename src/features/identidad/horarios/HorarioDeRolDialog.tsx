import { useState } from 'react'
import { ConfirmationRequiredError } from '@/shared/api/apiErrors'
import { Button } from '@/shared/ui/Button'
import { Dialog } from '@/shared/ui/Dialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { FranjaFields } from './FranjaFields'
import { errorDeFranja, FRANJA_NUEVA, FRANJAS_MAX } from './franjas'
import type { HorarioDeRol } from './horariosApi'
import { useGuardarHorario } from './useHorarios'

interface HorarioDeRolDialogProps {
  rol: HorarioDeRol
  onClose: () => void
  onDone: (message: string) => void
}

/** Cualquier horario o una o más franjas. Si el servidor pide confirmar, muestra su pregunta. */
export function HorarioDeRolDialog({ rol, onClose, onDone }: HorarioDeRolDialogProps) {
  const [conFranjas, setConFranjas] = useState(rol.franjas !== null)
  const [franjas, setFranjas] = useState(
    rol.franjas === null || rol.franjas.length === 0 ? [FRANJA_NUEVA] : rol.franjas,
  )
  const [intento, setIntento] = useState(false)
  const guardar = useGuardarHorario()
  const pregunta = guardar.error instanceof ConfirmationRequiredError ? guardar.error.message : null

  const enviar = (confirmado: boolean) => {
    setIntento(true)
    if (conFranjas && franjas.some((franja) => errorDeFranja(franja) !== null)) return
    guardar.mutate(
      { rolUuid: rol.uuid, franjas: conFranjas ? franjas : null, confirmado },
      {
        onSuccess: ({ message }) => {
          onDone(message ?? 'Se guardó el horario.')
        },
      },
    )
  }
  const cambiar = (nuevas: typeof franjas) => {
    guardar.reset()
    setFranjas(nuevas)
  }
  const elegir = (valor: boolean) => () => {
    guardar.reset()
    setConFranjas(valor)
  }

  return (
    <Dialog
      title={`Horario de ${rol.nombre}`}
      description="Fuera de su horario el sistema no deja entrar y avisa el intento. Con más de un rol, vale la suma de los horarios."
      onClose={onClose}
    >
      <label className="checkbox-field">
        <input type="radio" name="horario" checked={!conFranjas} onChange={elegir(false)} />
        Cualquier horario
      </label>
      <label className="checkbox-field">
        <input type="radio" name="horario" checked={conFranjas} onChange={elegir(true)} />
        Solo en estas franjas
      </label>
      {conFranjas ? (
        <>
          {franjas.map((franja, indice) => (
            <FranjaFields
              key={indice}
              numero={indice + 1}
              franja={franja}
              error={intento ? errorDeFranja(franja) : null}
              onChange={(nueva) => {
                cambiar(franjas.with(indice, nueva))
              }}
              onQuitar={
                franjas.length === 1
                  ? null
                  : () => {
                      cambiar(franjas.toSpliced(indice, 1))
                    }
              }
            />
          ))}
          <p className="field__hint">
            Si el turno cruza la medianoche, cargá dos franjas: una hasta las 24:00 y otra desde las
            00:00.
          </p>
          <Button
            disabled={franjas.length >= FRANJAS_MAX}
            onClick={() => {
              cambiar([...franjas, FRANJA_NUEVA])
            }}
          >
            Sumar otra franja
          </Button>
        </>
      ) : null}
      <FormMessage message={guardar.error?.message} />
      <div className="dialog__actions">
        <Button
          className={pregunta === null ? 'button--primary' : 'button--danger'}
          disabled={guardar.isPending}
          onClick={() => {
            enviar(pregunta !== null)
          }}
        >
          {guardar.isPending
            ? 'Guardando…'
            : pregunta === null
              ? 'Guardar el horario'
              : 'Sí, guardarlo igual'}
        </Button>
      </div>
    </Dialog>
  )
}
