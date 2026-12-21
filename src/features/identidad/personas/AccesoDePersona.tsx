import { useState } from 'react'
import { Button } from '@/shared/ui/Button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { FormMessage } from '@/shared/ui/FormMessage'
import { editarPersona, type FichaDePersona } from './personasApi'
import { useCambiarPersona } from './usePersonas'

interface AccesoDePersonaProps {
  persona: FichaDePersona
  onDone: (message: string) => void
}

/** Sacar o devolver el acceso. No se borra a nadie: su historia queda. */
export function AccesoDePersona({ persona, onDone }: AccesoDePersonaProps) {
  const [confirmando, setConfirmando] = useState(false)
  const cambiar = useCambiarPersona((activo: boolean) => editarPersona(persona.uuid, { activo }))
  const guardar = (activo: boolean) => {
    cambiar.mutate(activo, {
      onSuccess: ({ message }) => {
        setConfirmando(false)
        onDone(message ?? 'Se guardaron los cambios.')
      },
    })
  }

  if (!persona.activo) {
    return (
      <>
        <Button
          disabled={cambiar.isPending}
          onClick={() => {
            guardar(true)
          }}
        >
          Devolver el acceso
        </Button>
        <FormMessage message={cambiar.error?.message} />
      </>
    )
  }
  return (
    <>
      <Button
        className="button--danger"
        onClick={() => {
          cambiar.reset()
          setConfirmando(true)
        }}
      >
        Sacar el acceso
      </Button>
      {confirmando ? (
        <ConfirmDialog
          title={`Sacar el acceso a ${persona.nombre}`}
          description="No va a poder entrar y se le cierran las sesiones abiertas. Lo que hizo queda guardado y se le puede devolver el acceso cuando quieras."
          confirmLabel="Sacar el acceso"
          pending={cambiar.isPending}
          error={cambiar.error?.message}
          onConfirm={() => {
            guardar(false)
          }}
          onClose={() => {
            setConfirmando(false)
          }}
        />
      ) : null}
    </>
  )
}
