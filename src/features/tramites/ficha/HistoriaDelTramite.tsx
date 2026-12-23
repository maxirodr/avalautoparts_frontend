import { cuando } from '@/shared/format/cuando'
import type { Tramite } from '../api/tramitesApi'

export function HistoriaDelTramite({ historia }: { historia: Tramite['historia'] }) {
  if (historia.length === 0) return null
  return (
    <section className="tramite-panel" aria-label="Historia del trámite">
      <h2>Historia</h2>
      <ol className="tramite-lista">
        {historia.map((paso) => (
          <li key={paso.cuando + paso.estado}>
            <strong>{paso.estado_etiqueta}</strong> · {cuando(paso.cuando)}
            {paso.quien === null ? '' : ` · ${paso.quien}`}
            {paso.motivo === null ? null : <span className="data-table__muted">{paso.motivo}</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}
