import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { usePerfil } from '@/features/identidad/session/PerfilContext'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { Screen } from '@/shared/ui/Screen'
import { LoadingState } from '@/shared/ui/states/LoadingState'
import { QueryProblem } from '@/shared/ui/states/QueryProblem'
import { CLAVE_CONSULTAS, claveDeConsulta, fetchConsulta, type Consulta } from '../api/consultasApi'
import { CLAVE_TRABAJO } from '../api/ordenesApi'
import { RUTA_CONSULTAS, rutaDeOrden } from '../rutasDeOrdenes'
import { dondeEsta, nombreDeLaPieza, nombreDelVehiculo, TONO_DE_LA_CONSULTA } from '../textos'
import { AccionesDeLaConsulta } from './AccionesDeLaConsulta'
import { HiloDeLaConsulta } from './HiloDeLaConsulta'
import { ResponderConsulta } from './ResponderConsulta'
import '../ordenes.css'

const CADA_MEDIO_MINUTO = 30_000

/** La consulta al buscador (C.5): el hilo entre el mostrador y el predio, con foto y tiempo de respuesta. */
export function ConsultaPage() {
  const { consulta: uuid = '' } = useParams()
  const queryClient = useQueryClient()
  const perfil = usePerfil()
  const pregunta = useCan('ordenes.consultar')
  const responde = useCan('ordenes.responder_consulta')
  const [aviso, setAviso] = useState<string | null>(null)
  const consulta = useQuery({
    queryKey: claveDeConsulta(uuid),
    queryFn: async () => (await fetchConsulta(uuid)).data,
    // La respuesta del otro lado aparece sola, sin recargar.
    refetchInterval: CADA_MEDIO_MINUTO,
  })

  if (consulta.isPending) return <LoadingState label="Cargando la consulta…" />
  if (consulta.isError) {
    return <QueryProblem error={consulta.error} onRetry={() => void consulta.refetch()} />
  }
  const { data } = consulta
  const esMia = perfil !== null && perfil.uuid === data.vendedor?.uuid
  const escribe = data.estado !== 'cerrada' && ((esMia && pregunta) || (!esMia && responde))
  const alCambiar = (nueva: Consulta, mensaje: string | null) => {
    queryClient.setQueryData(claveDeConsulta(uuid), nueva)
    void queryClient.invalidateQueries({ queryKey: CLAVE_CONSULTAS, refetchType: 'inactive' })
    void queryClient.invalidateQueries({ queryKey: CLAVE_TRABAJO })
    setAviso(mensaje)
  }
  const rp = data.vehiculo?.rp ?? null

  return (
    <Screen
      title="Consulta al buscador"
      lead="Para el desarme fino: rejillas, teclas, estéreos, estado real"
      actions={
        <Link className="button-link" to={RUTA_CONSULTAS}>
          Todas las consultas
        </Link>
      }
      foot="Queda registrado quién preguntó, quién respondió, cuánto tardó y con qué foto."
    >
      <div className="consulta">
        <section className="consulta__hilo" aria-label="Conversación">
          <header className="consulta__cabecera">
            <h2>
              {rp === null ? null : `RP ${rp} · `}
              {nombreDeLaPieza(data.pieza)}
            </h2>
            <ul className="chips">
              <li>
                <Chip tone={TONO_DE_LA_CONSULTA[data.estado]}>
                  {data.minutos_de_respuesta === null
                    ? data.estado_etiqueta
                    : `${data.estado_etiqueta} · tardó ${data.minutos_de_respuesta} min`}
                </Chip>
              </li>
              {data.pieza.a_confirmar === true ? (
                <li>
                  <Chip tone="warning">Pieza a confirmar</Chip>
                </li>
              ) : null}
            </ul>
            {data.pieza.uuid === null ? <p>La pieza no estaba cargada en el stock.</p> : null}
            {data.pieza.condicion_entrega === null ? null : (
              <p>Se entrega: {data.pieza.condicion_entrega}</p>
            )}
          </header>
          <HiloDeLaConsulta mensajes={data.mensajes ?? []} />
          <FormMessage tone="success" message={aviso} />
          {data.orden_uuid === null ? null : (
            <p className="ordenes-aviso">
              Terminó en una orden de desarme.{' '}
              <Link to={rutaDeOrden(data.orden_uuid)}>Ver la orden</Link>
            </p>
          )}
          {escribe ? (
            <ResponderConsulta consulta={uuid} comoBuscador={!esMia} onEnviado={alCambiar} />
          ) : null}
          <AccionesDeLaConsulta consulta={data} onCambio={alCambiar} />
        </section>
        <VehiculoConsultado consulta={data} />
      </div>
    </Screen>
  )
}

function VehiculoConsultado({ consulta }: { consulta: Consulta }) {
  const { vehiculo } = consulta
  return (
    <aside className="consulta__vehiculo" aria-label="Vehículo consultado">
      <p className="ordenes-etiqueta">Vehículo consultado</p>
      {vehiculo === null ? (
        <p>No se sabe de qué vehículo es.</p>
      ) : (
        <>
          {vehiculo.rp === null ? null : <p className="ordenes-rp">RP {vehiculo.rp}</p>}
          <p>{nombreDelVehiculo(vehiculo)}</p>
          <p className="ordenes-donde">{dondeEsta(vehiculo, consulta.ubicacion)}</p>
        </>
      )}
      <dl className="ordenes-datos">
        <div>
          <dt>Preguntó</dt>
          <dd>{consulta.vendedor?.nombre ?? '—'}</dd>
        </div>
        <div>
          <dt>Respondió</dt>
          <dd>{consulta.buscador?.nombre ?? 'Todavía nadie'}</dd>
        </div>
      </dl>
    </aside>
  )
}
