import { Link } from 'react-router'
import { useCan } from '@/app/permissions/PermissionsContext'
import { cuando } from '@/shared/format/cuando'
import { DataTable, type Column } from '@/shared/table/DataTable'
import { Chip } from '@/shared/ui/Chip'
import type { PiezaDeLaLista, Tramite } from '../api/tramitesApi'
import { rutaDeLaLista } from '../rutasDeTramites'

const COLUMNAS: readonly Column<PiezaDeLaLista>[] = [
  {
    header: 'Pieza',
    cell: ({ descripcion, codigo, requiere_ingeniero }) => (
      <>
        {descripcion}
        {requiere_ingeniero ? ' *' : ''}
        <span className="data-table__muted">{codigo}</span>
      </>
    ),
  },
  {
    header: 'Número grabado',
    cell: ({ exige_numero_grabado, falta_numero_grabado, numero_grabado }) => {
      if (falta_numero_grabado) return <Chip tone="danger">Falta</Chip>
      return exige_numero_grabado ? numero_grabado : '—'
    },
  },
  {
    header: 'Oblea',
    cell: ({ numero_etiqueta, destildada }) => {
      if (destildada) return 'No vino en la planilla del ente: no lleva oblea'
      return numero_etiqueta === null ? (
        'Sin oblea'
      ) : (
        <span className="oblea-numero">{numero_etiqueta}</span>
      )
    },
  },
]

/** Las piezas que se declaran recuperables: quién armó la lista, cuándo y con qué código (§6.3). */
export function ListaDePiezasPanel({ tramite }: { tramite: Tramite }) {
  const gestiona = useCan('tramites.gestionar')
  const { lista } = tramite
  return (
    <section className="tramite-panel" aria-label="Piezas recuperables">
      <h2>Piezas recuperables ({lista.piezas.length})</h2>
      <p>
        {lista.congelada_at === null
          ? 'La lista se puede cambiar hasta que se presente. Es una declaración jurada.'
          : `Presentada ${cuando(lista.congelada_at)}${lista.armada_por === null ? '' : ` por ${lista.armada_por}`}: ya no se cambia.`}
        {lista.codigo_inscripcion === null
          ? ''
          : ` Código de inscripción: ${lista.codigo_inscripcion}.`}
      </p>
      {gestiona && tramite.estado === 'armando' ? (
        <div className="tramite-acciones">
          <Link className="button-link" to={rutaDeLaLista(tramite.uuid)}>
            Armar la lista
          </Link>
        </div>
      ) : null}
      {lista.piezas.length === 0 ? null : (
        <DataTable
          label="Piezas recuperables"
          columns={COLUMNAS}
          rows={lista.piezas}
          rowKey={({ pieza_uuid }) => pieza_uuid}
        />
      )}
    </section>
  )
}
