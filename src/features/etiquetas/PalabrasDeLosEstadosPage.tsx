import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { CambiarPalabraDialog } from './CambiarPalabraDialog'
import { etiquetasKey, fetchEtiquetas, type EtiquetaDeEstado } from './etiquetasApi'

const COLUMNAS: readonly Column<EtiquetaDeEstado>[] = [
  { header: 'Estado', cell: ({ estado, etiqueta }) => estado ?? etiqueta },
  { header: 'Palabra que se ve', cell: ({ etiqueta }) => etiqueta },
]

/** Las palabras con que cada estado se le muestra a la gente (E1-IDE-09): las cambia el sistema. */
export function PalabrasDeLosEstadosPage() {
  const palabras = useQuery({
    queryKey: etiquetasKey,
    queryFn: async () => (await fetchEtiquetas()).data,
  })
  const edita = useCan('parametros.editar')
  const [cambiando, setCambiando] = useState<EtiquetaDeEstado | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  if (palabras.isPending) return <LoadingState label="Cargando las palabras…" />
  if (palabras.isError) {
    return <QueryProblem error={palabras.error} onRetry={() => void palabras.refetch()} />
  }
  const circuitos = [...new Set(palabras.data.map(({ circuito }) => circuito))]
  // Quien solo consulta las mira: sin la columna de cambios.
  const columnas: readonly Column<EtiquetaDeEstado>[] = !edita
    ? COLUMNAS
    : [
        ...COLUMNAS,
        {
          header: 'Cambios',
          cell: (palabra) => (
            <Button
              aria-label={`Cambiar la palabra de ${palabra.estado ?? palabra.etiqueta}`}
              onClick={() => {
                setAviso(null)
                setCambiando(palabra)
              }}
            >
              Cambiar
            </Button>
          ),
        },
      ]

  return (
    <Screen
      title="Palabras de los estados"
      lead={
        edita
          ? 'Cómo se ve cada estado en pantalla: cambia la palabra, no lo que hace el sistema'
          : 'Cómo se ve cada estado en pantalla. Desde acá no podés cambiar nada.'
      }
    >
      <FormMessage tone="success" message={aviso} />
      {palabras.data.length === 0 ? <EmptyState title="Todavía no hay palabras cargadas" /> : null}
      {circuitos.map((circuito) => (
        <section key={circuito} aria-label={circuito}>
          <h2>{circuito}</h2>
          <DataTable
            label={`Palabras de ${circuito}`}
            columns={columnas}
            rows={palabras.data.filter((palabra) => palabra.circuito === circuito)}
            rowKey={({ id }) => String(id)}
          />
        </section>
      ))}
      {cambiando === null ? null : (
        <CambiarPalabraDialog
          palabra={cambiando}
          onClose={() => {
            setCambiando(null)
          }}
          onDone={(mensaje) => {
            setCambiando(null)
            setAviso(mensaje)
          }}
        />
      )}
    </Screen>
  )
}
