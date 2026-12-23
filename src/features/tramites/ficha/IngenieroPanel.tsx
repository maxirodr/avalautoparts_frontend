import { useNavigate } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { cuando } from '@/shared/format/cuando'
import { Button } from '@/shared/ui/Button'
import { Chip } from '@/shared/ui/Chip'
import { FormMessage } from '@/shared/ui/FormMessage'
import { darPaso, type Tramite } from '../api/tramitesApi'
import { useCambiarTramite } from '../hooks/useTramites'
import { rutaDelAnexo } from '../rutasDeTramites'
import { TablaDePapeles } from './TablaDePapeles'

interface IngenieroPanelProps {
  tramite: Tramite
  onHecho: (mensaje: string | null) => void
}

/** El ingeniero no entra al sistema (§6.3): se le manda el anexo y vuelven dos archivos firmados. */
export function IngenieroPanel({ tramite, onHecho }: IngenieroPanelProps) {
  const gestiona = useCan('tramites.gestionar')
  const navigate = useNavigate()
  const { ingeniero, uuid } = tramite
  const emitir = useCambiarTramite(() => darPaso(uuid, 'anexo-ingeniero'))

  return (
    <section className="tramite-panel" aria-label="Constancia del ingeniero">
      <h2>Constancia del ingeniero</h2>
      <p>
        {ingeniero.completa ? (
          <Chip tone="success">La constancia ya está</Chip>
        ) : (
          <>
            <Chip tone="warning">Falta la constancia</Chip> Sin el informe firmado, las piezas con
            asterisco no se recuperan: tiene que estar antes de presentar la baja.
          </>
        )}
      </p>
      <p>
        {ingeniero.anexo_emitido_at === null
          ? 'El anexo todavía no se emitió.'
          : `Anexo emitido ${cuando(ingeniero.anexo_emitido_at)}.`}
        {ingeniero.anexo_desactualizado
          ? ' Después se sumaron piezas con asterisco: hay que emitirlo de nuevo.'
          : ''}
      </p>
      {gestiona ? (
        <div className="tramite-acciones">
          <Button
            className="button--primary"
            disabled={emitir.isPending}
            onClick={() => {
              emitir.mutate(undefined, { onSuccess: () => void navigate(rutaDelAnexo(uuid)) })
            }}
          >
            {ingeniero.anexo_emitido_at === null ? 'Emitir el anexo' : 'Emitir el anexo de nuevo'}
          </Button>
        </div>
      ) : null}
      <FormMessage message={emitir.error?.message} />
      <TablaDePapeles
        label="Papeles del ingeniero"
        casoUuid={tramite.caso?.uuid}
        onHecho={onHecho}
        papeles={[
          {
            tipo: 'informe_ingeniero',
            nombre: 'Informe firmado y sellado',
            papel: ingeniero.papeles.informe_ingeniero,
          },
          {
            tipo: 'constancia_ingeniero',
            nombre: 'Constancia',
            papel: ingeniero.papeles.constancia_ingeniero,
          },
        ]}
      />
    </section>
  )
}
