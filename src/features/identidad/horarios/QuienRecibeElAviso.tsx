import { useState } from 'react'
import { useCanAny } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { DestinatariosDialog } from './DestinatariosDialog'
import type { Destinatarios, Horarios } from './horariosApi'
import { useDestinatarios } from './useHorarios'

function enPalabras({ personas, roles, permisos }: Destinatarios): string {
  const nombres = [
    ...roles.map(({ nombre }) => `rol ${nombre}`),
    ...permisos.map(({ descripcion }) => `quienes pueden ${descripcion}`),
    ...personas.map(({ nombre }) => nombre),
  ]
  return nombres.length === 0 ? 'Los administradores generales' : nombres.join(', ')
}

interface QuienRecibeElAvisoProps {
  horarios: Horarios
  onDone: (message: string) => void
}

export function QuienRecibeElAviso({ horarios, onDone }: QuienRecibeElAvisoProps) {
  const destinatarios = useDestinatarios()
  const [cambiando, setCambiando] = useState(false)
  // Lo eligen quienes configuran los avisos o los horarios; quien solo consulta, lo ve.
  const elige = useCanAny(['avisos.configurar', 'identidad.franjas'])

  if (destinatarios.isPending) return <LoadingState label="Cargando a quién se avisa…" />
  if (destinatarios.isError) {
    return <QueryProblem error={destinatarios.error} onRetry={() => void destinatarios.refetch()} />
  }
  return (
    <section className="horarios__aviso" aria-labelledby="horarios-aviso">
      <h2 id="horarios-aviso">A quién se le avisa un intento fuera de horario</h2>
      <p>{enPalabras(destinatarios.data)}</p>
      {elige ? (
        <Button
          onClick={() => {
            setCambiando(true)
          }}
        >
          Cambiar a quién se avisa
        </Button>
      ) : null}
      {cambiando ? (
        <DestinatariosDialog
          horarios={horarios}
          actuales={destinatarios.data}
          onClose={() => {
            setCambiando(false)
          }}
          onDone={(mensaje) => {
            setCambiando(false)
            onDone(mensaje)
          }}
        />
      ) : null}
    </section>
  )
}
