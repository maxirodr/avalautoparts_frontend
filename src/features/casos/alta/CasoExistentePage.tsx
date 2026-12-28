import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useDraftRef } from '@/shared/forms/draftRef'
import { useDraftReady } from '@/shared/forms/useDraftReady'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { completarCaso, editarCaso } from '../api/fichaApi'
import { nombreDelVehiculo, rpDelCaso } from '../componentes/nombreDelVehiculo'
import { rutaDelCaso } from '../rutasDeCasos'
import { useFichaDelCaso, useOpcionesDeCasos } from '../useCasos'
import { CasoForm } from './CasoForm'
import { RpQueAsigna } from './RpQueAsigna'
import { TIPO_DE_BORRADOR } from './useBorradorDelCaso'
import { valoresDeLaFicha } from './valoresDelCaso'
import '../casos.css'

/** Un vehículo que llegó sin cargar: administración completa sus datos y recién ahí toma el RP. */
export function CompletarCasoPage() {
  const { uuid = '' } = useParams()
  const borrador = useDraftRef(TIPO_DE_BORRADOR, uuid)
  const listo = useDraftReady(borrador)
  if (!listo) return <LoadingState label="Preparando el alta…" />
  return <CasoExistente uuid={uuid} completa borrador={borrador} />
}

export function EditarCasoPage() {
  const { uuid = '' } = useParams()
  return <CasoExistente uuid={uuid} completa={false} borrador={null} />
}

interface CasoExistenteProps {
  uuid: string
  completa: boolean
  borrador: ReturnType<typeof useDraftRef>
}

function CasoExistente({ uuid, completa, borrador }: CasoExistenteProps) {
  const navigate = useNavigate()
  const opciones = useOpcionesDeCasos()
  const ficha = useFichaDelCaso(uuid)
  const [vuelta, setVuelta] = useState(0)

  for (const consulta of [ficha, opciones]) {
    if (consulta.isError) {
      return <QueryProblem error={consulta.error} onRetry={() => void consulta.refetch()} />
    }
  }
  if (ficha.data === undefined || opciones.data === undefined) {
    return <LoadingState label="Cargando el caso…" />
  }
  const { vehiculo, rp } = ficha.data
  const nombre = nombreDelVehiculo({
    marca: vehiculo?.marca?.nombre ?? null,
    modelo: vehiculo?.modelo?.nombre ?? null,
  })

  return (
    <Screen
      title={completa ? 'Completar el caso' : `Corregir el RP ${rpDelCaso(rp)}`}
      lead={
        completa
          ? 'Llegó al predio sin estar cargado · al completarlo toma su RP'
          : `${nombre} · lo que cambies queda registrado`
      }
    >
      <CasoForm
        key={vuelta}
        opciones={opciones.data}
        valores={valoresDeLaFicha(ficha.data)}
        borrador={borrador}
        accion={completa ? 'Completar el caso' : 'Guardar los cambios'}
        mandar={(pedido) => (completa ? completarCaso(uuid, pedido) : editarCaso(uuid, pedido))}
        onEmpezarDeNuevo={() => {
          setVuelta(vuelta + 1)
        }}
        onDone={({ message }) => {
          void navigate(rutaDelCaso(uuid), {
            state: { aviso: message ?? 'Se guardaron los datos del caso.', problema: null },
          })
        }}
      >
        {completa ? <RpQueAsigna /> : null}
      </CasoForm>
    </Screen>
  )
}
