import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { fetchPlantillas, plantillasQueryKey, type Plantilla } from '../api/plantillasApi'
import { EditarPlantillaDialog } from '../components/EditarPlantillaDialog'
import '../components/avisos.css'

/** Los textos ya armados de los avisos (§6.1): se leen y se cambian sin programador. */
export function PlantillasPage() {
  const plantillas = useQuery({
    queryKey: plantillasQueryKey,
    queryFn: async () => (await fetchPlantillas()).data,
  })
  const [editando, setEditando] = useState<Plantilla | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  // Quien solo consulta los lee; cambiarlos es de quien edita los parámetros.
  const cambia = useCan('parametros.editar')

  if (plantillas.isPending) return <LoadingState label="Cargando los textos…" />
  if (plantillas.isError) {
    return <QueryProblem error={plantillas.error} onRetry={() => void plantillas.refetch()} />
  }
  const columnasParaLeer: readonly Column<Plantilla>[] = [
    { header: 'Aviso', cell: ({ nombre }) => nombre },
    {
      header: 'Texto',
      cell: ({ asunto, cuerpo }) => (
        <>
          <strong>{asunto}</strong>
          <p className="aviso-cuerpo">{cuerpo}</p>
        </>
      ),
    },
    {
      header: 'Estado',
      cell: ({ activo }) => (
        <Chip tone={activo ? 'success' : 'muted'}>{activo ? 'Se manda' : 'No se manda'}</Chip>
      ),
    },
  ]
  const columnaParaCambiar: Column<Plantilla> = {
    header: 'Cambiar',
    cell: (plantilla) => (
      <Button
        aria-label={`Editar el texto de ${plantilla.nombre}`}
        onClick={() => {
          setAviso(null)
          setEditando(plantilla)
        }}
      >
        Editar
      </Button>
    ),
  }
  const columnas = cambia ? [...columnasParaLeer, columnaParaCambiar] : columnasParaLeer

  return (
    <Screen
      title="Textos de los avisos"
      lead={
        cambia
          ? 'Lo que dice cada aviso que sale por correo, con las palabras de ustedes'
          : 'Lo que dice cada aviso que sale por correo. Desde acá no podés cambiar nada.'
      }
      foot="Lo que va entre llaves, como {rp} o {dominio}, se completa solo con los datos de cada caso."
    >
      <FormMessage tone="success" message={aviso} />
      {plantillas.data.length === 0 ? (
        <EmptyState
          title="Todavía no hay textos cargados"
          description="Aparecen acá cuando se cargan los mensajes ya armados del sistema actual."
        />
      ) : (
        <DataTable
          label="Textos de los avisos"
          columns={columnas}
          rows={plantillas.data}
          rowKey={({ uuid }) => uuid}
        />
      )}
      {editando === null ? null : (
        <EditarPlantillaDialog
          plantilla={editando}
          onClose={() => {
            setEditando(null)
          }}
          onDone={(mensaje) => {
            setEditando(null)
            setAviso(mensaje)
          }}
        />
      )}
    </Screen>
  )
}
