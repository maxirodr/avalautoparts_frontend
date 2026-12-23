import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { darPaso, guardarCircuito, type Paso, type Tramite } from '../api/tramitesApi'
import { mensajeDeError } from '../components/mensajeDeError'
import { PreguntaDelServidor } from '../components/PreguntaDelServidor'
import { useCambiarTramite } from '../hooks/useTramites'
import { ElegirCircuitoDialog } from './ElegirCircuitoDialog'
import { FinalizarDialog } from './FinalizarDialog'
import { pasosPosibles } from './pasosPosibles'
import { RechazarDialog } from './RechazarDialog'

interface PasosDelTramiteProps {
  tramite: Tramite
  onHecho: (mensaje: string | null) => void
}
type Ventana = 'finalizar' | 'rechazar' | 'circuito'

/** Qué se hace ahora con esta baja. Lo que falta para poder hacerlo lo contesta el servidor. */
export function PasosDelTramite({ tramite, onHecho }: PasosDelTramiteProps) {
  const [ventana, setVentana] = useState<Ventana | null>(null)
  const gestiona = useCan('tramites.gestionar')
  const finaliza = useCan('tramites.finalizar')
  const paso = useCambiarTramite(({ que, confirmar }: { que: Paso; confirmar: boolean }) =>
    darPaso(tramite.uuid, que, { confirmar }),
  )
  const circuito = useCambiarTramite((nuevo: Tramite['circuito']) =>
    guardarCircuito(tramite.uuid, nuevo),
  )
  const cerrar = () => {
    setVentana(null)
  }
  const hacer = (que: Paso, confirmar: boolean) => {
    onHecho(null)
    paso.mutate(
      { que, confirmar },
      {
        onSuccess: ({ message }) => {
          onHecho(message)
        },
      },
    )
  }
  const terminar = (mensaje: string | null) => {
    cerrar()
    onHecho(mensaje)
  }

  return (
    <section className="tramite-panel" aria-label="Qué sigue">
      <h2>{tramite.estado_etiqueta}</h2>
      {tramite.estado === 'rechazado' ? <p>{tramite.rechazo_motivo}</p> : null}
      {tramite.documentacion_en_bahia_at === null && tramite.enviado_at === null ? (
        <p>La documentación física todavía no está en Bahía Blanca: sin eso no se envía.</p>
      ) : null}
      <div className="tramite-acciones">
        {gestiona
          ? pasosPosibles(tramite).map(({ que, texto, principal }) => (
              <Button
                key={que}
                className={principal ? 'button--primary' : undefined}
                disabled={paso.isPending}
                onClick={() => {
                  hacer(que, false)
                }}
              >
                {texto}
              </Button>
            ))
          : null}
        {gestiona && tramite.estado === 'armando' ? (
          <Button
            onClick={() => {
              circuito.reset()
              setVentana('circuito')
            }}
          >
            Cambiar el circuito
          </Button>
        ) : null}
        {finaliza && tramite.estado === 'enviado' ? (
          <>
            <Button
              className="button--primary"
              onClick={() => {
                setVentana('finalizar')
              }}
            >
              Registrar la aprobación
            </Button>
            <Button
              onClick={() => {
                setVentana('rechazar')
              }}
            >
              Registrar un rechazo
            </Button>
          </>
        ) : null}
      </div>
      <FormMessage message={mensajeDeError(paso.error)} />
      <PreguntaDelServidor
        error={paso.error}
        pending={paso.isPending}
        onClose={paso.reset}
        onConfirm={() => {
          if (paso.variables !== undefined) hacer(paso.variables.que, true)
        }}
      />
      {ventana === 'finalizar' ? (
        <FinalizarDialog uuid={tramite.uuid} onClose={cerrar} onHecho={terminar} />
      ) : null}
      {ventana === 'rechazar' ? (
        <RechazarDialog uuid={tramite.uuid} onClose={cerrar} onHecho={terminar} />
      ) : null}
      {ventana === 'circuito' ? (
        <ElegirCircuitoDialog
          title="Cambiar el circuito"
          inicial={tramite.circuito}
          pending={circuito.isPending}
          error={circuito.error?.message}
          onClose={cerrar}
          onElegir={(nuevo) => {
            circuito.mutate(nuevo, {
              onSuccess: ({ message }) => {
                terminar(message)
              },
            })
          }}
        />
      ) : null}
    </section>
  )
}
