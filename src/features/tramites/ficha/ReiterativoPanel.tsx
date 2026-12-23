import { useState } from 'react'
import { useCan } from '@/app/permissions/PermissionsContext'
import { cuando } from '@/shared/format/cuando'
import { Button } from '@/shared/ui/Button'
import { FormMessage } from '@/shared/ui/FormMessage'
import { darPaso, type Paso, type Tramite } from '../api/tramitesApi'
import { mensajeDeError } from '../components/mensajeDeError'
import { PreguntaDelServidor } from '../components/PreguntaDelServidor'
import { useCambiarTramite } from '../hooks/useTramites'
import { CorreoDelRegistroDialog } from './CorreoDelRegistroDialog'
import { EstadoDelReenvio } from './EstadoDelReenvio'

interface ReiterativoPanelProps {
  tramite: Tramite
  onHecho: (mensaje: string | null) => void
}

/** Volver a mandarle la planilla al registro (§6.3): siempre lo confirma una persona. */
export function ReiterativoPanel({ tramite, onHecho }: ReiterativoPanelProps) {
  const gestiona = useCan('tramites.gestionar')
  const [editando, setEditando] = useState(false)
  const paso = useCambiarTramite(({ que, confirmar }: { que: Paso; confirmar: boolean }) =>
    darPaso(tramite.uuid, que, { confirmar }),
  )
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
  const { ultimo_reenvio: ultimo, correo_registro: correo } = tramite

  return (
    <section
      className={tramite.reenvio_propuesto ? 'tramite-panel tramite-aviso' : 'tramite-panel'}
      aria-label="Reiterativo"
    >
      <h2>Reiterativo</h2>
      {tramite.reenvio_propuesto ? (
        <p>Pasó el plazo sin aprobación: hay que volver a mandar la planilla.</p>
      ) : null}
      <p>Correo del registro: {correo ?? 'sin cargar'}</p>
      {ultimo === null ? null : (
        <div>
          Último reenvío{ultimo.confirmado_at === null ? '' : ` · ${cuando(ultimo.confirmado_at)}`}
          {ultimo.confirmado_por === null ? '' : ` · ${ultimo.confirmado_por}`}{' '}
          <EstadoDelReenvio reenvio={ultimo} />
        </div>
      )}
      {gestiona ? (
        <div className="tramite-acciones">
          {tramite.estado === 'enviado' ? (
            <>
              <Button
                className="button--primary"
                disabled={paso.isPending}
                onClick={() => {
                  hacer('reenviar', false)
                }}
              >
                Volver a mandar la planilla
              </Button>
              <Button
                disabled={paso.isPending}
                onClick={() => {
                  hacer('reenviado-por-fuera', false)
                }}
              >
                Anotar que ya la mandé por fuera
              </Button>
            </>
          ) : null}
          <Button
            onClick={() => {
              setEditando(true)
            }}
          >
            {correo === null ? 'Cargar el correo del registro' : 'Cambiar el correo del registro'}
          </Button>
        </div>
      ) : null}
      <FormMessage message={mensajeDeError(paso.error)} />
      <PreguntaDelServidor
        error={paso.error}
        pending={paso.isPending}
        onClose={paso.reset}
        onConfirm={() => {
          hacer('reenviar', true)
        }}
      />
      {editando ? (
        <CorreoDelRegistroDialog
          uuid={tramite.uuid}
          inicial={correo ?? ''}
          onClose={() => {
            setEditando(false)
          }}
          onHecho={(mensaje) => {
            setEditando(false)
            onHecho(mensaje)
          }}
        />
      ) : null}
    </section>
  )
}
