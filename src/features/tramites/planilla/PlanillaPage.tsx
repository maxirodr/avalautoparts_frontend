import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { EmptyState } from '@/shared/ui/states/EmptyState'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { subirPlanilla } from '../api/planillasApi'
import { SubirArchivoDialog } from '../components/SubirArchivoDialog'
import { rutaDelTramite } from '../rutasDeTramites'
import { RevisionDePlanilla } from './RevisionDePlanilla'
import { useCambiarPlanilla, usePlanilla, usePlanillas } from './usePlanillas'
import '../components/tramites.css'

/** Importar la planilla del ente (C.2): se sube el PDF, se revisa y recién ahí se carga. */
export function PlanillaPage() {
  const { uuid = '' } = useParams()
  const importa = useCan('tramites.importar')
  const [subiendo, setSubiendo] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const planillas = usePlanillas(uuid)
  const ultima = planillas.data?.[0]?.uuid ?? null
  const planilla = usePlanilla(ultima)
  const subir = useCambiarPlanilla((archivo: File) => subirPlanilla(uuid, archivo))
  const error = planillas.error ?? planilla.error

  if (error !== null) {
    const reintentar = planillas.isError ? planillas.refetch : planilla.refetch
    return <QueryProblem error={error} onRetry={() => void reintentar()} />
  }
  if (planillas.isPending || (ultima !== null && planilla.isPending)) {
    return <LoadingState label="Leyendo la planilla…" />
  }

  return (
    <Screen
      title="Importar la planilla del ente"
      lead="El PDF que devolvió el ente, en una hoja o en varias"
      foot="Hasta que confirmes, las piezas siguen sin oblea: no se facturan ni se entregan."
      actions={
        <>
          {importa ? (
            <Button
              className={ultima === null ? 'button--primary' : undefined}
              onClick={() => {
                setMensaje(null)
                setSubiendo(true)
              }}
            >
              {ultima === null ? 'Subir la planilla' : 'Subir otra planilla'}
            </Button>
          ) : null}
          <Link className="button-link" to={rutaDelTramite(uuid)}>
            Volver al trámite
          </Link>
        </>
      }
    >
      <FormMessage tone="success" message={mensaje} />
      {planilla.data === undefined ? (
        <EmptyState
          title="Todavía no se subió la planilla"
          description="El sistema lee las piezas y sus números de oblea: no hay que tipearlos."
        />
      ) : (
        <RevisionDePlanilla planilla={planilla.data} onHecho={setMensaje} />
      )}
      {subiendo ? (
        <SubirArchivoDialog
          title="Subir la planilla del ente"
          description="El PDF tal como lo mandó el ente. Subir dos veces el mismo no duplica nada."
          accept="application/pdf"
          pending={subir.isPending}
          onClose={() => {
            setSubiendo(false)
          }}
          onSubir={(archivo, alFallar) => {
            subir.mutate(archivo, {
              onSuccess: ({ message }) => {
                setSubiendo(false)
                setMensaje(message)
              },
              onError: alFallar,
            })
          }}
        />
      ) : null}
    </Screen>
  )
}
