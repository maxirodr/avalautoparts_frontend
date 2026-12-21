import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { RUTA_USUARIOS } from '../session/navegacionDeSesion'
import { AccesoDePersona } from './AccesoDePersona'
import { AjustesDePersona } from './AjustesDePersona'
import { DatosDePersonaVista } from './DatosDePersonaVista'
import { EditarDatosForm } from './EditarDatosForm'
import { EstadoDeAcceso } from './PersonasTabla'
import { RolesDePersona } from './RolesDePersona'
import { useFicha, useOpcionesDePersonas } from './usePersonas'
import './persona.css'

/** La ficha de una persona: sus datos, sus roles, sus accesos puntuales y si entra o no. */
export function PersonaPage() {
  const { uuid = '' } = useParams()
  const ficha = useFicha(uuid)
  const opciones = useOpcionesDePersonas()
  const [aviso, setAviso] = useState<string | null>(null)

  if (ficha.isError) {
    return <QueryProblem error={ficha.error} onRetry={() => void ficha.refetch()} />
  }
  if (opciones.isError) {
    return <QueryProblem error={opciones.error} onRetry={() => void opciones.refetch()} />
  }
  if (ficha.isPending || opciones.isPending) return <LoadingState label="Cargando la persona…" />
  const persona = ficha.data

  return (
    <Screen
      title={persona.nombre}
      actions={
        <>
          <Link className="button-link" to={RUTA_USUARIOS}>
            Volver a usuarios
          </Link>
          {persona.editable ? <AccesoDePersona persona={persona} onDone={setAviso} /> : null}
        </>
      }
    >
      <div>
        <EstadoDeAcceso activo={persona.activo} />
      </div>
      <FormMessage tone="success" message={aviso} />
      <div className="ficha-persona">
        <section className="ficha-persona__bloque" aria-label="Datos">
          <h2>Datos</h2>
          {persona.editable ? (
            <EditarDatosForm
              key={persona.uuid}
              persona={persona}
              opciones={opciones.data}
              onDone={setAviso}
            />
          ) : (
            <DatosDePersonaVista persona={persona} />
          )}
        </section>
        <div className="ficha-persona__columna">
          <section className="ficha-persona__bloque" aria-label="Roles">
            <h2>Qué puede hacer</h2>
            <RolesDePersona persona={persona} opciones={opciones.data} onDone={setAviso} />
          </section>
          <section className="ficha-persona__bloque" aria-label="Accesos puntuales">
            <h2>Accesos puntuales</h2>
            <AjustesDePersona persona={persona} opciones={opciones.data} onDone={setAviso} />
          </section>
          {persona.administra_areas.length === 0 ? null : (
            <section className="ficha-persona__bloque" aria-label="Administra">
              <h2>Administra</h2>
              <p>{persona.administra_areas.map(({ nombre }) => nombre).join(', ')}</p>
            </section>
          )}
        </div>
      </div>
    </Screen>
  )
}
