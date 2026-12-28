import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { rutaDelCaso } from '@/features/casos/rutasDeCasos'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RegistrarDialog, type Carga } from './componentes/RegistrarDialog'
import { vueltaALaBaja } from './componentes/cargas'
import { DatosDelExpediente } from './expediente/DatosDelExpediente'
import { DatosDeEntradaDialog } from './expediente/DatosDeEntradaDialog'
import { ExencionDePatentes } from './expediente/ExencionDePatentes'
import { LlevaDenuncia } from './expediente/LlevaDenuncia'
import { Mantenimiento } from './expediente/Mantenimiento'
import { RecorridoDel08 } from './expediente/RecorridoDel08'
import { TramitesImpositivos } from './expediente/TramitesImpositivos'
import { useExpediente } from './useCasos08'
import '@/features/casos/casos.css'

/** El expediente de un 08: todo lo que pasó con el vehículo entero, cada fecha con su comprobante. */
export function ExpedientePage() {
  const { uuid = '' } = useParams()
  const expediente = useExpediente(uuid)
  const gestiona = useCan('casos08.gestionar')
  const decide = useCan('casos08.decidir_desarme')
  const [abierto, setAbierto] = useState<Carga | 'datos' | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  if (expediente.isPending) return <LoadingState label="Cargando el expediente…" />
  if (expediente.isError) {
    return <QueryProblem error={expediente.error} onRetry={() => void expediente.refetch()} />
  }
  const { data } = expediente
  const { caso } = data
  const enMarcha = data.cerrado_at === null && data.vuelve_a_la_baja === null
  const abrir = (cual: Carga | 'datos') => {
    setAviso(null)
    setAbierto(cual)
  }
  const cargar = gestiona && enMarcha ? abrir : null
  const cerrar = () => {
    setAbierto(null)
  }
  const terminar = (mensaje: string) => {
    setAbierto(null)
    setAviso(mensaje)
  }

  return (
    <Screen
      title={`08 · RP ${caso.rp ?? '—'}`}
      lead={[caso.marca, caso.modelo, caso.anio, caso.dominio].filter(Boolean).join(' ')}
      actions={
        <>
          <Link className="button-link" to={rutaDelCaso(caso.uuid)}>
            Ver el caso
          </Link>
          {decide && enMarcha && data.venta === null ? (
            <Button
              onClick={() => {
                abrir(vueltaALaBaja())
              }}
            >
              Vuelve a la baja
            </Button>
          ) : null}
        </>
      }
    >
      <FormMessage tone="success" message={aviso} />
      <DatosDelExpediente
        expediente={data}
        onCambiar={
          cargar === null
            ? null
            : () => {
                abrir('datos')
              }
        }
      />
      <RecorridoDel08 expediente={data} cargar={cargar} />
      {cargar !== null && data.denuncia === null ? <LlevaDenuncia expediente={data} /> : null}
      <TramitesImpositivos tramites={data.tramites} cargar={cargar} />
      <ExencionDePatentes
        caso={caso.uuid}
        exencion={data.exencion}
        cargar={cargar}
        onDone={setAviso}
      />
      <Mantenimiento expediente={data} cargar={cargar} />
      {abierto === 'datos' ? (
        <DatosDeEntradaDialog expediente={data} onClose={cerrar} onDone={terminar} />
      ) : null}
      {abierto === null || abierto === 'datos' ? null : (
        <RegistrarDialog caso={caso.uuid} carga={abierto} onClose={cerrar} onDone={terminar} />
      )}
    </Screen>
  )
}
