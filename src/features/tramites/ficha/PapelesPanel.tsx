import type { Tramite } from '../api/tramitesApi'
import { TablaDePapeles } from './TablaDePapeles'

interface PapelesPanelProps {
  tramite: Tramite
  onHecho: (mensaje: string | null) => void
}

/** Lo que se le manda al ente y lo que vuelve aprobado (§6.3). */
export function PapelesPanel({ tramite, onHecho }: PapelesPanelProps) {
  const { papeles } = tramite
  return (
    <section className="tramite-panel" aria-label="Papeles del trámite">
      <h2>Papeles del trámite</h2>
      <TablaDePapeles
        label="Papeles del trámite"
        casoUuid={tramite.caso?.uuid}
        onHecho={onHecho}
        papeles={[
          {
            tipo: 'formulario_baja_firmado',
            nombre: 'Formulario de baja firmado y escaneado',
            papel: papeles.formulario_baja_firmado,
          },
          {
            tipo: 'copia_aprobada',
            nombre: 'Copia aprobada que devuelve el ente',
            papel: papeles.copia_aprobada,
          },
        ]}
      />
    </section>
  )
}
