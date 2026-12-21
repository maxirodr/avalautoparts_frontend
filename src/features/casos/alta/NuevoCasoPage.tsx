import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { useDraftRef } from '@/shared/forms/draftRef'
import { useDraftReady } from '@/shared/forms/useDraftReady'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { crearCaso } from '../api/fichaApi'
import { rutaDelCaso } from '../rutasDeCasos'
import { useOpcionesDeCasos } from '../useCasos'
import { CASO_VACIO } from './casoFormSchema'
import { CasoForm } from './CasoForm'
import { FotosDelAlta } from './FotosDelAlta'
import { RpQueAsigna } from './RpQueAsigna'
import { subirFotosDelAlta } from './subirFotosDelAlta'
import { TIPO_DE_BORRADOR } from './useBorradorDelCaso'
import '../casos.css'

/** Alta del caso (C.1): los datos del vehículo, la compañía y el siniestro; el sistema asigna el RP. */
export function NuevoCasoPage() {
  const navigate = useNavigate()
  const opciones = useOpcionesDeCasos()
  const borrador = useDraftRef(TIPO_DE_BORRADOR, 'nuevo')
  const listo = useDraftReady(borrador)
  const subeFotos = useCan('casos.editar')
  const [fotos, setFotos] = useState<File[]>([])
  const [vuelta, setVuelta] = useState(0)

  if (opciones.isError) {
    return <QueryProblem error={opciones.error} onRetry={() => void opciones.refetch()} />
  }
  if (opciones.isPending || !listo) return <LoadingState label="Preparando el alta…" />

  return (
    <Screen
      title="Nuevo caso"
      lead="La asignación de la compra llegó por correo · administración da de alta el caso"
      foot="El vehículo tiene su RP desde el primer día: puede tenerlo y estar todavía viajando."
    >
      <CasoForm
        key={vuelta}
        opciones={opciones.data}
        valores={CASO_VACIO}
        borrador={borrador}
        accion="Dar de alta el caso"
        mandar={crearCaso}
        onEmpezarDeNuevo={() => {
          setVuelta(vuelta + 1)
        }}
        onDone={({ data, message }) => {
          void subirFotosDelAlta(data.uuid, fotos).then((problema) =>
            navigate(rutaDelCaso(data.uuid), {
              state: { aviso: message ?? 'El caso quedó dado de alta.', problema },
            }),
          )
        }}
      >
        <RpQueAsigna />
        {subeFotos ? <FotosDelAlta fotos={fotos} onChange={setFotos} /> : null}
      </CasoForm>
    </Screen>
  )
}
