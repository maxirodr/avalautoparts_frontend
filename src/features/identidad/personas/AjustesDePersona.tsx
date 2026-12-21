import { useState } from 'react'
import { cuando } from '@/shared/format/cuando'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { AjusteDialog } from './AjusteDialog'
import {
  borrarAjuste,
  type Ajuste,
  type FichaDePersona,
  type OpcionesDePersonas,
} from './personasApi'
import { useCambiarPersona } from './usePersonas'

interface AjustesDePersonaProps {
  persona: FichaDePersona
  opciones: OpcionesDePersonas
  onDone: (message: string) => void
}

function origen({ motivo, otorgado_por, fecha }: Ajuste): string {
  return [
    motivo,
    otorgado_por === null ? null : `lo hizo ${otorgado_por}`,
    fecha === null ? null : cuando(fecha),
  ]
    .filter((parte) => parte !== null)
    .join(' · ')
}

/** Los accesos puntuales: qué se le sumó o se le quitó, por qué y quién. */
export function AjustesDePersona({ persona, opciones, onDone }: AjustesDePersonaProps) {
  const [abierto, setAbierto] = useState(false)
  const borrar = useCambiarPersona((clave: string) => borrarAjuste(persona.uuid, clave))

  return (
    <>
      {persona.ajustes.length === 0 ? (
        <p>No tiene accesos puntuales: ve lo que le dan sus roles.</p>
      ) : (
        <ul className="ajustes">
          {persona.ajustes.map((ajuste) => (
            <li key={ajuste.clave} className="ajustes__item">
              <div>
                <Chip tone={ajuste.efecto === 'concede' ? 'success' : 'warning'}>
                  {ajuste.efecto === 'concede' ? 'Sumado' : 'Quitado'}
                </Chip>{' '}
                <strong>{ajuste.descripcion}</strong>
                <p className="ajustes__origen">{origen(ajuste)}</p>
              </div>
              {persona.editable && ajuste.editable ? (
                <Button
                  aria-label={`Deshacer: ${ajuste.descripcion}`}
                  disabled={borrar.isPending}
                  onClick={() => {
                    borrar.mutate(ajuste.clave, {
                      onSuccess: ({ message }) => {
                        onDone(message ?? 'Vuelve a regir lo que le dan sus roles.')
                      },
                    })
                  }}
                >
                  Deshacer
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <FormMessage message={borrar.error?.message} />
      {persona.editable ? (
        <div>
          <Button
            onClick={() => {
              setAbierto(true)
            }}
          >
            Sumar o quitar un acceso
          </Button>
        </div>
      ) : null}
      {abierto ? (
        <AjusteDialog
          persona={persona}
          opciones={opciones}
          onClose={() => {
            setAbierto(false)
          }}
          onDone={(mensaje) => {
            setAbierto(false)
            onDone(mensaje)
          }}
        />
      ) : null}
    </>
  )
}
