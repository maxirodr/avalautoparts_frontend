import { useState } from 'react'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { HorarioDeRolDialog } from './HorarioDeRolDialog'
import type { HorarioDeRol } from './horariosApi'
import { QuienRecibeElAviso } from './QuienRecibeElAviso'
import { useHorarios } from './useHorarios'
import './horarios.css'

/** El horario de acceso de cada perfil y a quién se le avisa el intento (§5.2). */
export function HorariosPage() {
  const horarios = useHorarios()
  const [editando, setEditando] = useState<HorarioDeRol | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  if (horarios.isPending) return <LoadingState label="Cargando los horarios…" />
  if (horarios.isError) {
    return <QueryProblem error={horarios.error} onRetry={() => void horarios.refetch()} />
  }
  const columnas: readonly Column<HorarioDeRol>[] = [
    {
      header: 'Rol',
      cell: ({ nombre, activo }) => (
        <>
          {nombre} {activo ? null : <Chip tone="muted">Sin usar</Chip>}
        </>
      ),
    },
    { header: 'Cuándo puede entrar', cell: ({ resumen }) => resumen },
    {
      header: 'Cambiar',
      cell: (rol) => (
        <Button
          aria-label={`Cambiar el horario de ${rol.nombre}`}
          onClick={() => {
            setMensaje(null)
            setEditando(rol)
          }}
        >
          Cambiar
        </Button>
      ),
    },
  ]

  return (
    <Screen
      title="Horarios de acceso"
      lead="Cuándo puede entrar cada rol: en cualquier horario o dentro de una franja"
      foot="Si el horario termina con la sesión abierta, el sistema la cierra."
    >
      <FormMessage tone="success" message={mensaje} />
      <DataTable
        label="Horarios de acceso"
        columns={columnas}
        rows={horarios.data.roles}
        rowKey={({ uuid }) => uuid}
      />
      <QuienRecibeElAviso horarios={horarios.data} onDone={setMensaje} />
      {editando === null ? null : (
        <HorarioDeRolDialog
          rol={editando}
          onClose={() => {
            setEditando(null)
          }}
          onDone={(texto) => {
            setEditando(null)
            setMensaje(texto)
          }}
        />
      )}
    </Screen>
  )
}
